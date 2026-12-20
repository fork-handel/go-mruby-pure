Pod::Spec.new do |s|
  s.name           = 'FileProviderDomain'
  s.version        = '1.0.0'
  s.summary        = 'Registers the OpenCloud File Provider domain'
  s.author         = ''
  s.homepage       = 'https://opencloud.eu'
  s.platforms      = { :ios => '16.0' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
