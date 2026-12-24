"""Check the Xcode target and bundle inputs on macOS without compiling for iOS."""
from pathlib import Path
import json, re, subprocess, struct

root = Path(__file__).resolve().parents[1]
ios = root / 'ios'
proj = ios / 'Orbit.xcodeproj/project.pbxproj'
project = json.loads(subprocess.check_output(['plutil','-convert','json','-o','-',proj]))
objects = project['objects']
target, = [o for o in objects.values() if o['isa']=='PBXNativeTarget']
phases = {objects[k]['isa']:objects[k] for k in target['buildPhases']}

def paths(phase):
    return {objects[objects[k]['fileRef']]['path'] for k in phases[phase]['files']}

resources = paths('PBXResourcesBuildPhase')
for f in resources | paths('PBXSourcesBuildPhase'):
    assert (ios / f).exists(), f
page = (root/'index.html').read_text()
for file in re.findall(r'<script src="([^"]+)"', page) + ['index.html','styles.css','music','icons','manifest.webmanifest']:
    assert '../'+file.split('?')[0] in resources, file
assert 'Assets.xcassets' in resources
assert 'Orbit.swift' in paths('PBXSourcesBuildPhase')
icon = ios/'Assets.xcassets/AppIcon.appiconset'
entry = json.loads((icon/'Contents.json').read_text())['images'][0]
data = (icon/entry['filename']).read_bytes()
assert struct.unpack('>II',data[16:24]) == (1024,1024)
assert data[25] in (2,3) and b'tRNS' not in data
subprocess.run(['swiftc','-frontend','-parse',ios/'Orbit.swift'],check=True)
print('iPhone project links, icon, bundled inputs and Swift syntax passed')
