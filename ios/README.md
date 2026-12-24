# Orbit for iPhone

This portrait iPhone target uses SwiftUI and WKWebView to run the same Canvas game as the browser edition. The target includes the game files directly from the repository, so keep the whole checkout together. No package manager or remote game server is needed. The minimum deployment target is iOS 16.

## First run

1. Open `ios/Orbit.xcodeproj` in full Xcode with an iOS simulator runtime installed.
2. Select the Orbit target and an iPhone simulator, then press Command-R.
3. For a real phone, choose your team under Signing & Capabilities, replace the provisional bundle identifier if necessary, choose the connected phone and run.

The app uses system font fallbacks and loads the game from its bundle. It stores scores, achievements, settings and buff counts in its own Application Support directory. Safari progress stays separate. In-progress runs pause when the app becomes inactive. Closing the app or terminating the web process ends a run.

## Verification

Run from the repository root on a Mac.

```sh
python3 tests/check.py
python3 tests/iphone_check.py
xcodebuild -project ios/Orbit.xcodeproj -scheme Orbit -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

The first checks cover assets, effects, saves and project inputs. The final command requires full Xcode and compiles the simulator app. Complete these device checks before release.

- Launch in Airplane Mode on a fresh install. Check the title, all four difficulties and sound after the first tap.
- On a small iPhone and one with a Dynamic Island, check the score, shield count, pause control, scrollable panels and results.
- Hold a finger on the screen and add a second finger. Only the first touch should reverse direction.
- Pause and toggle haptics. Verify shield impacts, stage changes, crashes and victory on a real phone. Reopen and confirm the setting persists.
- Open Control Center or switch apps in a run. Return to a paused screen, then resume. Check audio after a call and after locking the phone.
- Use Dev Mode to check planet 20, the cannon, Mothership explosion and landing. Repeat with Reduce Motion enabled. Turn off Dev Mode and verify best score and achievements after relaunch.
- Check frame pacing and memory during a long Extreme run.

No signing identity is included. Confirm identifiers, distribution rights for bundled assets, privacy disclosures and store materials before distribution.
