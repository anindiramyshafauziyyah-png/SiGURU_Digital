import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  configureAndroidBuild,
  generateAppBuildGradleKts,
  patchAndroidManifest,
  patchAppBuildGradle,
  patchRootBuildGradle,
  patchStringsXmlForFlavors,
} from './configure-android-build';

test('patchAppBuildGradle sets versionCode/versionName and disables minifyEnabled in release', () => {
  const sampleGradle = `android {
    defaultConfig {
        applicationId "id.sch.guruadminpro.app"
        minSdkVersion rootProject.ext.minSdkVersion
        versionCode 1
        versionName "1.0"
    }
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}`;

  const patched = patchAppBuildGradle(sampleGradle, 14, '1.0.14');
  assert.match(patched, /versionCode 14/);
  assert.match(patched, /versionName "1\.0\.14"/);
  assert.match(patched, /minifyEnabled false/);
  assert.match(patched, /shrinkResources false/);
});

test('generateAppBuildGradleKts configures user and dev productFlavors cleanly', () => {
  const kts = generateAppBuildGradleKts(12, '1.0.12');
  assert.match(kts, /id\("org\.jetbrains\.kotlin\.android"\)/);
  assert.match(kts, /flavorDimensions \+= "environment"/);
  assert.match(kts, /create\("user"\)/);
  assert.match(kts, /applicationId = "id\.sch\.guruadminpro\.app"/);
  assert.match(kts, /resValue\("string", "app_name", "GURU ADMIN PRO"\)/);
  assert.match(kts, /buildConfigField\("boolean", "IS_DEVELOPER_MODE", "false"\)/);
  assert.match(kts, /create\("dev"\)/);
  assert.match(kts, /applicationId = "id\.sch\.guruadminpro\.dev"/);
  assert.match(kts, /resValue\("string", "app_name", "GURU ADMIN PRO DEV"\)/);
  assert.match(kts, /buildConfigField\("boolean", "IS_DEVELOPER_MODE", "true"\)/);
  assert.match(kts, /versionCode = 12/);
  assert.match(kts, /versionName = "1\.0\.12"/);
});

test('patchRootBuildGradle adds kotlin-gradle-plugin dependency once', () => {
  const sampleRoot = `buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.7.2'
    }
}`;
  const patched = patchRootBuildGradle(sampleRoot);
  assert.match(patched, /org\.jetbrains\.kotlin:kotlin-gradle-plugin:/);
  assert.equal(patchRootBuildGradle(patched), patched);
});

test('patchStringsXmlForFlavors strips app_name and title_activity_main to avoid resValue conflicts', () => {
  const xml = `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">GURU ADMIN PRO</string>
    <string name="title_activity_main">GURU ADMIN PRO</string>
    <string name="custom_url_scheme">id.sch.guruadminpro.app</string>
</resources>`;
  const patched = patchStringsXmlForFlavors(xml);
  assert.doesNotMatch(patched, /name="app_name"/);
  assert.doesNotMatch(patched, /name="title_activity_main"/);
  assert.match(patched, /name="custom_url_scheme"/);
});

test('patchAndroidManifest enforces android:testOnly="false", flavor label, fileprovider, and permissions', () => {
  const sampleManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:testOnly="true"
        android:allowBackup="true"
        android:label="Hardcoded App">
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="id.sch.guruadminpro.app.fileprovider" />
    </application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>`;

  const patched = patchAndroidManifest(sampleManifest);
  assert.doesNotMatch(patched, /android:testOnly="true"/);
  assert.match(patched, /android:testOnly="false"/);
  assert.match(patched, /android:label="@string\/app_name"/);
  assert.match(patched, /android:authorities="\$\{applicationId\}\.fileprovider"/);
  assert.match(patched, /android\.permission\.INTERNET/);
  assert.match(patched, /android\.permission\.ACCESS_NETWORK_STATE/);
});

test('configureAndroidBuild writes app/build.gradle.kts, Kotlin MainActivity + AppFlavorPlugin, and strips MainActivity.java', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'android-cfg-'));
  try {
    const appDir = path.join(tmpDir, 'app');
    const mainDir = path.join(appDir, 'src', 'main');
    const valuesDir = path.join(mainDir, 'res', 'values');
    const javaDir = path.join(mainDir, 'java', 'id', 'sch', 'guruadminpro', 'app');
    fs.mkdirSync(valuesDir, { recursive: true });
    fs.mkdirSync(javaDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'build.gradle'),
      `buildscript {\n  dependencies {\n    classpath 'com.android.tools.build:gradle:8.7.2'\n  }\n}\n`,
    );
    fs.writeFileSync(
      path.join(appDir, 'build.gradle'),
      `defaultConfig {\n  versionCode 1\n  versionName "1.0"\n}\n`,
    );
    fs.writeFileSync(
      path.join(valuesDir, 'strings.xml'),
      `<resources>\n  <string name="app_name">GURU ADMIN PRO</string>\n  <string name="custom_url_scheme">id.sch.guruadminpro.app</string>\n</resources>\n`,
    );
    fs.writeFileSync(
      path.join(javaDir, 'MainActivity.java'),
      `package id.sch.guruadminpro.app;\npublic class MainActivity {}\n`,
    );
    fs.writeFileSync(
      path.join(mainDir, 'AndroidManifest.xml'),
      `<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n  <application android:label="App"></application>\n</manifest>\n`,
    );

    const res = configureAndroidBuild({
      androidDir: tmpDir,
      versionCode: 5,
      versionName: '1.0.5',
      adiRegistrationProperties: 'token=TEST-ADI-VERIFY-123',
    });

    assert.equal(res.rootBuildGradleUpdated, true);
    assert.equal(res.appBuildGradleUpdated, true);
    assert.equal(res.appBuildGradleKtsWritten, true);
    assert.equal(res.stringsXmlUpdated, true);
    assert.equal(res.kotlinSourcesWritten, true);
    assert.equal(res.manifestUpdated, true);
    assert.equal(res.adiRegistrationWritten, true);
    assert.equal(res.versionCode, 5);
    assert.equal(res.versionName, '1.0.5');

    assert.equal(fs.existsSync(path.join(appDir, 'build.gradle')), false);
    assert.equal(fs.existsSync(path.join(appDir, 'build.gradle.kts')), true);
    assert.equal(fs.existsSync(path.join(javaDir, 'MainActivity.java')), false);
    assert.equal(fs.existsSync(path.join(javaDir, 'MainActivity.kt')), true);
    assert.equal(fs.existsSync(path.join(javaDir, 'AppFlavorPlugin.kt')), true);

    const mainKt = fs.readFileSync(path.join(javaDir, 'MainActivity.kt'), 'utf8');
    assert.match(mainKt, /WebView\.setWebContentsDebuggingEnabled\(BuildConfig\.IS_DEVELOPER_MODE\)/);
    assert.match(mainKt, /registerPlugin\(AppFlavorPlugin::class\.java\)/);

    assert.equal(
      fs.readFileSync(path.join(mainDir, 'assets', 'adi-registration.properties'), 'utf8'),
      'token=TEST-ADI-VERIFY-123\n',
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
