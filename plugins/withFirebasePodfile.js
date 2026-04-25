const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withFirebasePodfile(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podfilePath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let podfile = fs.readFileSync(podfilePath, 'utf8');

      // 1. Add Firebase static framework flag and modular headers
      if (!podfile.includes('$RNFirebaseAsStaticFramework')) {
        podfile = podfile.replace(
          "prepare_react_native_project!\n",
          "prepare_react_native_project!\n\n$RNFirebaseAsStaticFramework = true\nuse_modular_headers!\n"
        );
      }

      // 2. Set ios.useFrameworks = static in Podfile.properties.json
      //    so use_frameworks! :linkage => :static is activated (needed for Firebase Swift headers)
      const propsPath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile.properties.json');
      const props = JSON.parse(fs.readFileSync(propsPath, 'utf8'));
      props['ios.useFrameworks'] = 'static';
      fs.writeFileSync(propsPath, JSON.stringify(props, null, 2));

      // 3. In post_install, suppress the non-modular-include-in-framework-module error
      //    that React Native headers trigger when use_frameworks! is active.
      //    This is the officially recommended workaround from RN Firebase docs.
      if (!podfile.includes('CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES')) {
        podfile = podfile.replace(
          'react_native_post_install(',
          `installer.pods_project.targets.each do |target|
        target.build_configurations.each do |build_config|
          build_config.build_settings['CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES'] = 'YES'
        end
      end

      react_native_post_install(`,
        );
      }

      fs.writeFileSync(podfilePath, podfile);
      return cfg;
    },
  ]);
};
