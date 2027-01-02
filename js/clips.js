'use strict';

// Written by games-refresh/tools/synth_kids.py.
const SFX_CLIPS = {
  click: {"files": ["assets/sfx/click-1.mp3", "assets/sfx/click-2.mp3"], "gain": 0.3, "bend": 0.06},
  find: {"files": ["assets/sfx/find-1.mp3", "assets/sfx/find-2.mp3", "assets/sfx/find-3.mp3", "assets/sfx/find-4.mp3"], "gain": 0.5, "bend": 0.03},
  miss: {"files": ["assets/sfx/miss-1.mp3", "assets/sfx/miss-2.mp3", "assets/sfx/miss-3.mp3", "assets/sfx/miss-4.mp3", "assets/sfx/miss-5.mp3"], "gain": 0.35, "bend": 0.05},
  curtain: {"files": ["assets/sfx/curtain-1.mp3", "assets/sfx/curtain-2.mp3"], "gain": 0.4, "bend": 0.04},
  hint: {"files": ["assets/sfx/hint-1.mp3", "assets/sfx/hint-2.mp3", "assets/sfx/hint-3.mp3"], "gain": 0.22, "bend": 0.05},
  win: {"files": ["assets/sfx/win-1.mp3", "assets/sfx/win-2.mp3"], "gain": 0.5, "bend": 0.01},
};

// The free recordings used, for the Credits screen.
const SFX_CREDITS = [
  {"title": "Button Click", "author": "Mike Koenig", "source": "https://soundbible.com/893-Button-Click.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Click2", "author": "Sebastian", "source": "https://soundbible.com/1705-Click2.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Squeaky Toy Sound", "author": "Free Sounds Library", "source": "https://www.freesoundslibrary.com/squeaky-toy-sound/", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "www.freesoundslibrary.com"},
  {"title": "Shooting Star", "author": "Mike Koenig", "source": "https://soundbible.com/1744-Shooting-Star.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "SoundBible.com"},
  {"title": "Dog Squeaky Toy Sound", "author": "Free Sounds Library", "source": "https://www.freesoundslibrary.com/dog-squeaky-toy-sound/", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "www.freesoundslibrary.com"},
  {"title": "Magic Wand Noise", "author": "Mike Koenig", "source": "https://soundbible.com/474-Magic-Wand-Noise.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Dog Toy Squeaks", "author": "MIke Koenig", "source": "https://soundbible.com/186-Dog-Toy-Squeaks.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "SoundBible.com"},
  {"title": "Ting", "author": "Popup Pixels", "source": "https://soundbible.com/1628-Ting.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Duck Toy Call Sound Effect", "author": "Free Sounds Library", "source": "https://www.freesoundslibrary.com/duck-toy-call-sound-effect/", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "changes": "cut, converted and volume adjusted", "site": "www.freesoundslibrary.com"},
  {"title": "Sqeaking Door", "author": "Mike Koenig", "source": "https://soundbible.com/1870-Sqeaking-Door.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "SoundBible.com"},
  {"title": "Old Door Creaking", "author": "Mike Koenig", "source": "https://soundbible.com/1362-Old-Door-Creaking.html", "license": "Public domain", "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "SoundBible.com"},
  {"title": "Board Creak", "author": "Mike Koenig", "source": "https://soundbible.com/29-Board-Creak.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Broom Sweeping", "author": "Mike Koenig", "source": "https://soundbible.com/2104-Broom-Sweeping.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted, pitch changed", "site": "SoundBible.com"},
  {"title": "Rustle", "author": "Caroline Ford", "source": "https://soundbible.com/895-Rustle.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Ta Da", "author": "Mike Koenig", "source": "https://soundbible.com/1003-Ta-Da.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
  {"title": "Magical", "author": "Mike Koenig", "source": "https://soundbible.com/1088-Magical.html", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/", "changes": "cut, converted and volume adjusted", "site": "SoundBible.com"},
];
