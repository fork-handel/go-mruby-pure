/*
 * callback_dispatch.c
 * Copyright (C) 2026 nathan <nathan@elitedesk>
 *
 * Distributed under terms of the MIT license.
 */

#include <ruby.h>
#include <dlfcn.h>
#include <gio/gio.h>

/*
 * ruby-gnome's glib2 extension exports the callback dispatch thread and
 * GObject helpers, but does not expose them to Ruby or to out-of-tree code.
 *
 * They are needed because libsoup does its TLS handshake on a worker thread.
 * GIO then verifies the certificate from that thread, and when the TLS
 * database is implemented in Ruby - as ours is, to pin certificates - the
 * call comes from a thread Ruby does not own. ruby-gnome refuses to run a
 * callback in that situation unless a dispatch thread is running to hand the
 * callback over to.
 *
 * Verifying a certificate also returns GTlsCertificateFlags, which
 * ruby-gnome's vfunc marshaller cannot return from Ruby. The vfunc is
 * therefore installed here in C: it consults a C-side pinning table and
 * never calls back into Ruby from the worker thread.
 */

typedef void (*dispatch_thread_function)(void);
typedef gpointer (*rbgobj_instance_from_ruby_object_func)(VALUE obj);
typedef GType (*rbgobj_gtype_from_ruby_func)(VALUE klass);

static rbgobj_instance_from_ruby_object_func rbgobj_instance_from_ruby_object_ptr = NULL;
static rbgobj_gtype_from_ruby_func rbgobj_gtype_from_ruby_ptr = NULL;

static void
ensure_glib2(void)
{
  /*
   * Load glib2 the way Ruby loads it, so that RubyGems can find it:
   * rb_require would only look at $LOAD_PATH.
   */
  rb_funcall(rb_mKernel,
             rb_intern("require"),
             1,
             rb_str_new_cstr("glib2"));
}

static dispatch_thread_function
lookup_dispatch(const char *name)
{
  dispatch_thread_function function =
    (dispatch_thread_function)dlsym(RTLD_DEFAULT, name);

  if (function == NULL) {
    ensure_glib2();
    function = (dispatch_thread_function)dlsym(RTLD_DEFAULT, name);
  }

  if (function == NULL) {
    rb_raise(rb_eRuntimeError, "%s is not available: %s", name, dlerror());
  }

  return function;
}

static void
ensure_rbgobj(void)
{
  if (rbgobj_instance_from_ruby_object_ptr && rbgobj_gtype_from_ruby_ptr) {
    return;
  }

  ensure_glib2();

  rbgobj_instance_from_ruby_object_ptr =
    (rbgobj_instance_from_ruby_object_func)dlsym(RTLD_DEFAULT,
                                                 "rbgobj_instance_from_ruby_object");
  rbgobj_gtype_from_ruby_ptr =
    (rbgobj_gtype_from_ruby_func)dlsym(RTLD_DEFAULT,
                                       "rbgobj_gtype_from_ruby");

  if (!rbgobj_instance_from_ruby_object_ptr || !rbgobj_gtype_from_ruby_ptr) {
    rb_raise(rb_eRuntimeError,
             "ruby-gnome GObject helpers are not available: %s",
             dlerror());
  }
}

static VALUE
rb_callback_dispatch_start(VALUE self)
{
  lookup_dispatch("rbgutil_start_callback_dispatch_thread")();

  return Qnil;
}

static VALUE
rb_callback_dispatch_stop(VALUE self)
{
  lookup_dispatch("rbgutil_stop_callback_dispatch_thread")();

  return Qnil;
}

/* --- TLS database verification ----------------------------------------- */

typedef struct {
  GTlsDatabase *parent;
  GHashTable *pinned; /* hostname (gchar*) -> GTlsCertificate* */
  GMutex mutex;
} TlsDatabasePinning;

static GQuark
tls_database_pinning_quark(void)
{
  static GQuark quark = 0;

  if (quark == 0) {
    quark = g_quark_from_static_string("plaat-fm-tls-database-pinning");
  }

  return quark;
}

static void
tls_database_pinning_free(gpointer data)
{
  TlsDatabasePinning *pinning = data;

  if (pinning->parent) {
    g_object_unref(pinning->parent);
  }

  if (pinning->pinned) {
    g_hash_table_destroy(pinning->pinned);
  }

  g_mutex_clear(&pinning->mutex);
  g_free(pinning);
}

static TlsDatabasePinning *
tls_database_pinning_get(GTlsDatabase *database)
{
  return g_object_get_qdata(G_OBJECT(database), tls_database_pinning_quark());
}

static TlsDatabasePinning *
tls_database_pinning_ensure(GTlsDatabase *database)
{
  TlsDatabasePinning *pinning = tls_database_pinning_get(database);

  if (!pinning) {
    pinning = g_new0(TlsDatabasePinning, 1);
    g_mutex_init(&pinning->mutex);
    pinning->pinned = g_hash_table_new_full(g_str_hash,
                                            g_str_equal,
                                            g_free,
                                            g_object_unref);
    g_object_set_qdata_full(G_OBJECT(database),
                            tls_database_pinning_quark(),
                            pinning,
                            tls_database_pinning_free);
  }

  return pinning;
}

static const gchar *
identity_hostname(GSocketConnectable *identity, gchar **allocated)
{
  *allocated = NULL;

  if (G_IS_NETWORK_ADDRESS(identity)) {
    return g_network_address_get_hostname(G_NETWORK_ADDRESS(identity));
  }

  if (G_IS_NETWORK_SERVICE(identity)) {
    return g_network_service_get_domain(G_NETWORK_SERVICE(identity));
  }

  if (G_IS_INET_SOCKET_ADDRESS(identity)) {
    GInetAddress *address =
      g_inet_socket_address_get_address(G_INET_SOCKET_ADDRESS(identity));
    *allocated = g_inet_address_to_string(address);
    return *allocated;
  }

  return NULL;
}

static GTlsCertificateFlags
tls_database_verify_chain_trampoline(GTlsDatabase *self,
                                     GTlsCertificate *chain,
                                     const gchar *purpose,
                                     GSocketConnectable *identity,
                                     GTlsInteraction *interaction,
                                     GTlsDatabaseVerifyFlags flags,
                                     GCancellable *cancellable,
                                     GError **error)
{
  TlsDatabasePinning *pinning = tls_database_pinning_get(self);
  GTlsCertificateFlags result = G_TLS_CERTIFICATE_UNKNOWN_CA;

  if (pinning && pinning->parent) {
    GError *local_error = NULL;

    result = g_tls_database_verify_chain(pinning->parent,
                                         chain,
                                         purpose,
                                         identity,
                                         interaction,
                                         flags,
                                         cancellable,
                                         &local_error);
    if (local_error) {
      g_clear_error(&local_error);
      result = G_TLS_CERTIFICATE_UNKNOWN_CA;
    }
  }

  /* Trust a pinned certificate for this host, the way Geary does, but never
   * override a revoked one. */
  if (result != 0 &&
      (result & G_TLS_CERTIFICATE_REVOKED) == 0 &&
      g_strcmp0(purpose, G_TLS_DATABASE_PURPOSE_AUTHENTICATE_SERVER) == 0 &&
      identity != NULL &&
      pinning) {
    gchar *allocated = NULL;
    const gchar *hostname = identity_hostname(identity, &allocated);

    if (hostname) {
      g_mutex_lock(&pinning->mutex);
      GTlsCertificate *pinned =
        g_hash_table_lookup(pinning->pinned, hostname);
      if (pinned && g_tls_certificate_is_same(pinned, chain)) {
        result = 0;
      }
      g_mutex_unlock(&pinning->mutex);
    }

    g_free(allocated);
  }

  return result;
}

static VALUE
rb_tls_database_setup_pinning(VALUE self, VALUE rb_database, VALUE rb_parent)
{
  GTlsDatabase *database;
  GTlsDatabase *parent;
  TlsDatabasePinning *pinning;

  ensure_rbgobj();

  database = G_TLS_DATABASE(rbgobj_instance_from_ruby_object_ptr(rb_database));
  parent = G_TLS_DATABASE(rbgobj_instance_from_ruby_object_ptr(rb_parent));

  pinning = tls_database_pinning_ensure(database);

  g_mutex_lock(&pinning->mutex);
  if (pinning->parent) {
    g_object_unref(pinning->parent);
  }
  pinning->parent = g_object_ref(parent);
  g_mutex_unlock(&pinning->mutex);

  return rb_database;
}

static VALUE
rb_tls_database_pin(VALUE self,
                    VALUE rb_database,
                    VALUE rb_hostname,
                    VALUE rb_certificate)
{
  GTlsDatabase *database;
  GTlsCertificate *certificate;
  TlsDatabasePinning *pinning;
  const gchar *hostname;

  ensure_rbgobj();

  database = G_TLS_DATABASE(rbgobj_instance_from_ruby_object_ptr(rb_database));
  certificate =
    G_TLS_CERTIFICATE(rbgobj_instance_from_ruby_object_ptr(rb_certificate));
  hostname = StringValueCStr(rb_hostname);

  pinning = tls_database_pinning_ensure(database);

  g_mutex_lock(&pinning->mutex);
  g_hash_table_insert(pinning->pinned, g_strdup(hostname), g_object_ref(certificate));
  g_mutex_unlock(&pinning->mutex);

  return rb_certificate;
}

static VALUE
rb_tls_database_install_verify_chain(VALUE self, VALUE rb_klass)
{
  GType gtype;
  GTlsDatabaseClass *klass;

  ensure_rbgobj();

  gtype = rbgobj_gtype_from_ruby_ptr(rb_klass);
  if (gtype == G_TYPE_INVALID) {
    rb_raise(rb_eArgError, "not a registered GType");
  }

  klass = g_type_class_ref(gtype);
  klass->verify_chain = tls_database_verify_chain_trampoline;

  return Qnil;
}

void
Init_callback_dispatch(void)
{
  VALUE module = rb_define_module("CallbackDispatch");
  VALUE tls_database =
    rb_define_module_under(module, "TlsDatabase");

  rb_define_singleton_method(module, "start", rb_callback_dispatch_start, 0);
  rb_define_singleton_method(module, "stop", rb_callback_dispatch_stop, 0);

  rb_define_singleton_method(tls_database,
                             "setup_pinning",
                             rb_tls_database_setup_pinning,
                             2);
  rb_define_singleton_method(tls_database,
                             "pin",
                             rb_tls_database_pin,
                             3);
  rb_define_singleton_method(tls_database,
                             "install_verify_chain",
                             rb_tls_database_install_verify_chain,
                             1);
}
