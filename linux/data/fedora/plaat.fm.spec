# Fedora takes ruby and the GNOME stack from the distribution and the gems from
# us, the same division the .deb makes. Fedora ships every typelib inside the
# library package that owns it, so there is nothing here like Debian's
# gir1.2-* requires.
#
# The gems are installed from the files data/fedora/gems.lock.json names, which
# rpmbuild is handed in SOURCES; nothing is fetched during the build.
Name:           plaat.fm
Version:        0.1.0
Release:        1%{?dist}
Summary:        Empower your business
License:        MIT
URL:            https://plaat.fm

BuildRequires:  ruby-devel
BuildRequires:  gcc
BuildRequires:  gcc-c++
BuildRequires:  make
BuildRequires:  pkgconf-pkg-config
BuildRequires:  glib2-devel
BuildRequires:  gobject-introspection-devel
BuildRequires:  cairo-devel
BuildRequires:  cairo-gobject-devel
BuildRequires:  atk-devel
BuildRequires:  pango-devel
BuildRequires:  gdk-pixbuf2-devel
BuildRequires:  graphene-devel
BuildRequires:  gtk4-devel
BuildRequires:  libadwaita-devel
BuildRequires:  libsoup3-devel
BuildRequires:  rest-devel
BuildRequires:  libcloudproviders-devel
BuildRequires:  libsecret-devel
BuildRequires:  gcr-devel
BuildRequires:  webkitgtk6.0-devel
BuildRequires:  sqlite-devel
BuildRequires:  desktop-file-utils
BuildRequires:  libappstream-glib

Requires:       ruby >= 3.4
Requires:       gtk4 >= 4.20
Requires:       libadwaita >= 1.8
Requires:       libsoup3 >= 3.6
Requires:       rest >= 0.10
Requires:       libcloudproviders >= 0.3.6
Requires:       libsecret
Requires:       gcr
Requires:       webkitgtk6.0
Requires:       gobject-introspection

# The gems carry compiled extensions, so this is not a noarch package.
%description
plaat.fm is a desktop client for OpenCloud. It keeps the accounts you sign
into, puts each one in the file manager's sidebar, and opens their files in
tabs.

%prep
# Nothing to unpack: %%_sourcedir holds the tree and the gems already.

%build
# Nothing to build here. The gems are built in %%install, because their
# extensions are compiled straight into the buildroot's prefix.

%install
install -d %{buildroot}%{_libdir}/plaat.fm

# GEM_HOME rather than --install-dir, because every ruby-gnome extconf requires
# mkmf-gnome from the glib2 gem: the target has to be on the load path, not just
# the install destination. The gems are named in dependency order by
# bin/distro-gems, since --force skips the resolution that would reach for the
# network and a ruby-gnome extconf calls add_depend_package.
# Built outside the buildroot and moved in: Fedora compiles with -g, so a .so
# records the directory it was built in, and check-buildroot refuses to ship a
# file naming the buildroot. Deleting files cannot fix that -- the path is in
# the object -- so nothing is ever compiled under %%{buildroot}.
export GEM_HOME=%{_builddir}/plaat.fm-gems
export GEM_PATH=$GEM_HOME
gem install --local --force --no-document $(sed "s|^|%{_sourcedir}/|" %{_sourcedir}/gem-order)

# Shipping these would be 18MB of .gem copies and 13MB of C sources for
# extensions that are already built. Only the gem's own ext/ goes: a path like
# lib/json/ext/generator.so is the library, not a build directory.
rm -rf $GEM_HOME/cache
find $GEM_HOME/gems -mindepth 2 -maxdepth 2 -type d -name ext -exec rm -rf {} +
find $GEM_HOME \( -name mkmf.log -o -name gem_make.out \) -delete

cp -r $GEM_HOME %{buildroot}%{_libdir}/plaat.fm/gems

( cd %{_sourcedir}/ext && ruby extconf.rb && make )
install -Dm755 %{_sourcedir}/ext/callback_dispatch.so \
  %{buildroot}%{_libdir}/plaat.fm/callback_dispatch.so

cp -r %{_sourcedir}/lib %{_sourcedir}/exe %{_sourcedir}/core_ext %{_sourcedir}/data \
  %{buildroot}%{_libdir}/plaat.fm/

install -Dm755 %{_sourcedir}/data/fedora/launcher.sh %{buildroot}%{_bindir}/plaat.fm

install -Dm644 %{_sourcedir}/data/applications/fm.plaat.app.desktop \
  %{buildroot}%{_datadir}/applications/fm.plaat.app.desktop
install -Dm644 %{_sourcedir}/data/applications/plaat-fm-autostart.desktop \
  %{buildroot}%{_datadir}/applications/plaat-fm-autostart.desktop
install -Dm644 %{_sourcedir}/data/metainfo/fm.plaat.app.metainfo.xml \
  %{buildroot}%{_datadir}/metainfo/fm.plaat.app.metainfo.xml
install -Dm644 %{_sourcedir}/data/fm.plaat.app.png \
  %{buildroot}%{_datadir}/icons/hicolor/512x512/apps/fm.plaat.app.png
install -Dm644 %{_sourcedir}/data/dbus-1/services/fm.plaat.app.service \
  %{buildroot}%{_datadir}/dbus-1/services/fm.plaat.app.service
install -Dm644 %{_sourcedir}/data/glib-2.0/schemas/fm.plaat.app.gschema.xml \
  %{buildroot}%{_datadir}/glib-2.0/schemas/fm.plaat.app.gschema.xml

%check
desktop-file-validate %{buildroot}%{_datadir}/applications/fm.plaat.app.desktop
desktop-file-validate %{buildroot}%{_datadir}/applications/plaat-fm-autostart.desktop
appstream-util validate-relax --nonet \
  %{buildroot}%{_datadir}/metainfo/fm.plaat.app.metainfo.xml

%files
%{_bindir}/plaat.fm
%{_libdir}/plaat.fm/
%{_datadir}/applications/fm.plaat.app.desktop
%{_datadir}/applications/plaat-fm-autostart.desktop
%{_datadir}/metainfo/fm.plaat.app.metainfo.xml
%{_datadir}/icons/hicolor/512x512/apps/fm.plaat.app.png
%{_datadir}/dbus-1/services/fm.plaat.app.service
%{_datadir}/glib-2.0/schemas/fm.plaat.app.gschema.xml

%changelog
* Sat Nov 21 2026 Nathan Kidd <nathankidd@hey.com> - 0.1.0-1
- Initial package.
