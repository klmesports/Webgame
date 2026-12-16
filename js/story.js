import { getDisplayName, narrator, sfx } from './config.js';

export const MOODS = [
  [0x5e6b76, 0x9aa6af, 0xd8e2ea, 1.08], // Season 1: Overcast Kerala Monsoon
  [0x35558f, 0xffb27a, 0xffb066, 1.4], // Season 2: Golden Dusk
  [0x4a5866, 0x9faab2, 0xcfd8e6, 0.95], // Season 3: Monsoon Squall
  [0x2b2a55, 0xe0786a, 0xff9466, 1.2], // Season 4: Twilight
  [0x0b1630, 0x49618c, 0x9db8ff, 0.95], // Season 5: Night Expo
];

export const S1 = [
  {
    num: 1,
    titleMl: 'ആക്ട് 1 • ഘട്ടം 1 / 16 • പോർട്ടിക്കോ അലാം',
    titleEn: 'CHAPTER 1: PORTICO ALERT',
    objectiveMl: 'വൈവയ്ക്ക് മുൻപ് കിറ്റ് കാണാതായ വിവരം അറിയാൻ മെയിൻ പോർട്ടിക്കോയിലെ അബിനെയും ബിബിൻ രാജിനെയും കാണുക.',
    objectiveEn: 'MISSION: FIND ABIN & BIBIN RAJ',
    target: { x: 0, y: 0, z: -6.5 },
    speaker: 'അബിൻ & ബിബിൻ രാജ്',
    speakerEn: 'Abin',
    dialogueMl: 'അളിയാ! പ്രോജക്റ്റ് ബോക്സിൽ ESP32 മൈക്രോകൺട്രോളർ മാത്രമേയുള്ളൂ—സെൻസർ മൊഡ്യൂളും പവർ റിലേയും ആരോ മാറ്റിയിട്ടുണ്ട്! ആദ്യം പടിഞ്ഞാറേ വരാന്തയിലെ അക്ഷയിയെ കണ്ട് CCTV ലോക്ക് ചെക്ക് ചെയ്യാം.',
    dialogueEn: 'Watch out, faculty patrol ahead on the portico! Only the ESP32 board is left—meet Akshay on the west verandah to check the CCTV log.',
  },
  {
    num: 2,
    titleMl: 'ആക്ട് 1 • ഘട്ടം 2 / 16 • പടിഞ്ഞാറേ വരാന്തയിലെ സൂചന',
    titleEn: 'CHAPTER 2: WEST VERANDAH',
    objectiveMl: 'സെൻസർ മൊഡ്യൂൾ എവിടെയാണെന്ന സൂചനയ്ക്കായി പടിഞ്ഞാറേ വരാന്തയിലുള്ള അക്ഷയിയുടെ അടുത്തേക്ക് ചെല്ലുക.',
    objectiveEn: 'MISSION: MEET AKSHAY AT WEST WING',
    target: { x: -18.5, y: 0, z: 4.5 },
    speaker: 'അക്ഷയ്',
    speakerEn: 'Akshay',
    dialogueMl: 'രാവിലെ ആരോ ഒരു പ്രോജക്റ്റ് പാക്കറ്റുമായി കിഴക്കേ കാന്റീൻ ഭാഗത്തേക്ക് പോയിട്ടുണ്ട്. പക്ഷേ അവിടെ Jayan P Vijayam സാർ പട്രോൾ ചെയ്യുന്നുണ്ട്—സൂക്ഷിച്ച് പോയി ഇസ്ഹാക്കിനെ കാണൂ!',
    dialogueEn: 'Someone carried a kit box toward the east canteen block this morning. Watch out for Jayan P Vijayam patrolling the courtyard—reach Ishaque!',
  },
  {
    num: 3,
    titleMl: 'ആക്ട് 1 • ഘട്ടം 3 / 16 • കാന്റീൻ വിവരശേഖരണം',
    titleEn: 'CHAPTER 3: CANTEEN INTEL',
    objectiveMl: 'കട്ടൻ ചായ ബൂസ്റ്റിനും സെൻസർ ലൊക്കേഷനുമായി കിഴക്കുഭാഗത്തുള്ള കാന്റീനിൽ മുഹമ്മദ് ഇസ്ഹാക്കിനെ കാണുക.',
    objectiveEn: 'MISSION: GET CHAYA BOOST FROM ISHAQUE',
    target: { x: 23.5, y: 0, z: 13.5 },
    speaker: 'മുഹമ്മദ് ഇസ്ഹാക്ക്',
    speakerEn: 'Muhammed Ishaque',
    dialogueMl: 'ഈ ചൂട് കട്ടൻ ചായ കുടിക്കൂ! സെൻസർ ബോക്സ് തെക്കേ മുറ്റത്തെ വലിയ മരത്തിനടുത്തുള്ള ബെഞ്ചിൽ വെച്ചിട്ടുണ്ടെന്ന് കേട്ടു. ആദ്യം അവിടെ പോയി സെൻസർ കിറ്റ് എടുക്കുക.',
    dialogueEn: 'Drink this hot Kattan Chaya for a speed boost! The sensor kit is hidden under the south courtyard tree—grab it fast.',
  },
  {
    num: 4,
    titleMl: 'ആക്ട് 1 • ഘട്ടം 4 / 16 • തെക്കേ മുറ്റത്തെ സെൻസർ വീണ്ടെടുക്കൽ',
    titleEn: 'CHAPTER 4: SENSOR RECOVERY',
    objectiveMl: 'തെക്കേ മുറ്റത്തേക്ക് (x: 10, z: 24) നടന്ന് സെൻസർ മൊഡ്യൂൾ കിറ്റ് സുരക്ഷിതമായി എടുക്കുക.',
    objectiveEn: 'MISSION: RECOVER SENSOR MODULE',
    target: { x: 10, y: 0, z: 24 },
    speaker: 'അറിയിപ്പ്',
    speakerEn: 'System',
    dialogueMl: 'സെൻസർ മൊഡ്യൂൾ കിറ്റ് കൈക്കലാക്കി! ഇനി പടിഞ്ഞാറേ മുറ്റത്തേക്ക് (x: -11, z: 23) നീങ്ങി പവർ റിലേ എവിടെയാണെന്ന് ഉറപ്പാക്കുക.',
    dialogueEn: 'Sensor module secured! Move across the wet courtyard to the west tree line to trace the power relay signal.',
  },
  {
    num: 5,
    titleMl: 'ആക്ട് 1 • ഘട്ടം 5 / 16 • പടിഞ്ഞാറേ മുറ്റത്തെ തിരച്ചിൽ',
    titleEn: 'CHAPTER 5: WEST COURTYARD',
    objectiveMl: 'പടിഞ്ഞാറേ മുറ്റത്തെ മരച്ചുവട്ടിൽ (x: -11, z: 23) എത്തി അടുത്ത സിഗ്നൽ ട്രാക്ക് ചെയ്യുക.',
    objectiveEn: 'MISSION: TRACK RELAY SIGNAL',
    target: { x: -11, y: 0, z: 23 },
    speaker: 'അബിൻ (റേഡിയോ)',
    speakerEn: 'Abin (Radio)',
    dialogueMl: 'പവർ റിലേ ഒന്നാം നിലയിലെ റൗണ്ട് ബാൽക്കണിക്ക് സമീപമാണ്! കിഴക്കേ സ്റ്റെയർകേസ് വഴി മുകളിലേക്ക് കയറാൻ തയ്യാറാകൂ—Viswajith S സാർ മുറ്റത്ത് ശ്രദ്ധിക്കുന്നുണ്ട്.',
    dialogueEn: 'The power relay is upstairs near the first-floor balcony! Head for the east staircase—stay low past Viswajith S.',
  },
  {
    num: 6,
    titleMl: 'ആക്ട് 2 • ഘട്ടം 6 / 16 • കിഴക്കേ സ്റ്റെയർകേസ് കയറ്റം',
    titleEn: 'CHAPTER 6: EAST STAIRCASE',
    objectiveMl: 'കിഴക്കുഭാഗത്തെ സ്റ്റെയർകേസ് (x: 19.4, z: -17.2) കയറി ഒന്നാം നിലയിലേക്ക് പ്രവേശിക്കുക.',
    objectiveEn: 'MISSION: CLIMB TO FIRST FLOOR',
    target: { x: 19.4, y: 2.2, z: -17.2 },
    speaker: 'അറിയിപ്പ്',
    speakerEn: 'System',
    dialogueMl: 'സ്റ്റെയർകേസിലൂടെ ഒന്നാം നിലയിലേക്ക് കയറുന്നു! മുകളിൽ Bini B Tr നടക്കുന്നുണ്ട്—ശബ്ദമുണ്ടാക്കാതെ നീങ്ങുക.',
    dialogueEn: 'Ascending to the first floor. Bini B Tr is patrolling the upper corridor—keep crouched and move silently.',
  },
  {
    num: 7,
    titleMl: 'ആക്ട് 2 • ഘട്ടം 7 / 16 • ഒന്നാം നിലയിലെ കോറിഡോർ',
    titleEn: 'CHAPTER 7: UPPER CORRIDOR',
    objectiveMl: 'ഒന്നാം നിലയിലെ കിഴക്കേ കോറിഡോറിലൂടെ (x: 14, y: 4.4, z: -15.2) മുന്നോട്ട് നീങ്ങുക.',
    objectiveEn: 'MISSION: CROSS UPPER VERANDAH',
    target: { x: 14, y: 4.4, z: -15.2 },
    speaker: 'അറിയിപ്പ്',
    speakerEn: 'System',
    dialogueMl: 'കോറിഡോർ കടന്നു! ഇനി ഇടനാഴിയിലൂടെ ഒന്നാം നിലയിലെ ബാൽക്കണിയിലേക്ക് കടക്കണം.',
    dialogueEn: 'Corridor cleared! Slip across to the west-front balcony to retrieve the power relay.',
  },
  {
    num: 8,
    titleMl: 'ആക്ട് 2 • ഘട്ടം 8 / 16 • ബാൽക്കണിയിൽ നിന്ന് പവർ റിലേ',
    titleEn: 'CHAPTER 8: BALCONY RELAY',
    objectiveMl: 'ഒന്നാം നിലയിലെ ബാൽക്കണിയിൽ (x: -15, y: 4.4, z: -12.7) എത്തി പവർ റിലേ എടുക്കുക.',
    objectiveEn: 'MISSION: RETRIEVE POWER RELAY',
    target: { x: -15, y: 4.4, z: -12.7 },
    speaker: 'അറിയിപ്പ്',
    speakerEn: 'System',
    dialogueMl: 'പവർ റിലേയും ESP32 ചിപ്പും പൂർണ്ണമായി തിരിച്ചുകിട്ടി! എന്നാൽ എക്സ്റ്റേണൽ വൈവയ്ക്ക് മുൻപ് കോഡ് ഫ്ലാഷ് ചെയ്യാൻ Rafeek Sirajudeen സാറിന്റെ സഹായം വേണം.',
    dialogueEn: 'Power relay recovered! Now get downstairs and meet Rafeek Sirajudeen before the external viva begins.',
  },
  {
    num: 9,
    titleMl: 'ആക്ട് 2 • ഘട്ടം 9 / 16 • മഴയും താഴേക്കുള്ള തിരിച്ചിറക്കവും',
    titleEn: 'CHAPTER 9: MONSOON DESCENT',
    objectiveMl: 'മഴ പെയ്യാൻ തുടങ്ങിയിരിക്കുന്നു! സ്റ്റെയർകേസ് വഴി താഴെയിറങ്ങി പോർട്ടിക്കോയ്ക്ക് അടുത്തേക്ക് (x: 8, y: 0, z: -9) എത്തുക.',
    objectiveEn: 'MISSION: DESCEND TO PORTICO',
    target: { x: 8, y: 0, z: -9 },
    speaker: 'കാലാവസ്ഥാ മുന്നറിയിപ്പ്',
    speakerEn: 'Weather Alert',
    dialogueMl: 'പെട്ടെന്ന് മഴ പെയ്യുന്നു! തറയിൽ തെന്നാൻ സാധ്യതയുണ്ട്—സൂക്ഷിച്ച് താഴെയിറങ്ങി Rafeek Sirajudeen സാർ എവിടെയാണെന്ന് നോക്കുക.',
    dialogueEn: 'Heavy monsoon rain incoming! Wet tiles are slippery—head back down carefully.',
  },
  {
    num: 10,
    titleMl: 'ആക്ട് 2 • ഘട്ടം 10 / 16 • വാട്ടർ ടാങ്ക് ഭാഗത്തെ രഹസ്യ ചെക്ക്',
    titleEn: 'CHAPTER 10: WATER TOWER',
    objectiveMl: 'വടക്കുപടിഞ്ഞാറുള്ള വാട്ടർ ടാങ്ക് ഭാഗത്ത് (x: -32, y: 0, z: -22) പോയി ബാറ്ററി പായ്ക്ക് സുരക്ഷിതമാണോ എന്ന് പരിശോധിക്കുക.',
    objectiveEn: 'MISSION: CHECK BATTERY PACK',
    target: { x: -32, y: 0, z: -22 },
    speaker: 'അറിയിപ്പ്',
    speakerEn: 'System',
    dialogueMl: 'ലിഥിയം ബാറ്ററി പായ്ക്ക് കേടുപാടുകളില്ലാതെ ഇരിക്കുന്നു! ഇനി താഴത്തെ നിലയിലെ സ്റ്റാഫ് ബേയിലേക്ക് മടങ്ങാം.',
    dialogueEn: 'Lithium battery pack intact and dry! Head inside to the ground-floor staff bay.',
  },
  {
    num: 11,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 11 / 16 • Rafeek Sirajudeen സാറിനെ കാണുക',
    titleEn: 'CHAPTER 11: MENTOR BRIEFING',
    objectiveMl: 'താഴത്തെ നിലയിലെ മധ്യഭാഗത്തുള്ള (x: -2, y: 0.3, z: -20.5) Rafeek Sirajudeen സാറിനെ കാണുക.',
    objectiveEn: 'MISSION: MEET RAFEEK SIRAJUDEEN',
    target: { x: -2, y: 0.3, z: -20.5 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'നീ എല്ലാ ഭാഗങ്ങളും വീണ്ടെടുത്തല്ലോ! എക്സ്റ്റേണൽ എക്സാമിനർ അടുത്തുവരുന്നുണ്ട്—നമുക്ക് വേഗം ഇലക്ട്രോണിക്സ് ലാബിലേക്ക് നീങ്ങാം.',
    dialogueEn: 'Good, you recovered every component! The external examiner is arriving—follow me to the Electronics Lab quickly.',
  },
  {
    num: 12,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 12 / 16 • ലാബ് യാത്ര - ആദ്യ ഘട്ടം',
    titleEn: 'CHAPTER 12: WEST CORRIDOR',
    objectiveMl: 'Rafeek Sirajudeen സാറിനൊപ്പം പടിഞ്ഞാറേ ഇടനാഴിയിലേക്ക് (x: -22, y: 0, z: -4) നടക്കുക.',
    objectiveEn: 'MISSION: ESCORT TO WEST WING',
    target: { x: -22, y: 0, z: -4 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'സൂക്ഷിച്ച് നടക്കൂ! Namya മാഡവും Lijo സാറും അടുത്തുള്ള ഇടനാഴികളിൽ നിരീക്ഷിക്കുന്നുണ്ട്. ലാബിന്റെ വാതിലിലേക്ക് വേഗം എത്താം.',
    dialogueEn: 'Stay sharp—Namya and Lijo are watching the side corridors. Stick close and reach the Electronics Lab entrance.',
  },
  {
    num: 13,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 13 / 16 • ഇലക്ട്രോണിക്സ് ലാബ് പ്രവേശനം',
    titleEn: 'CHAPTER 13: LAB ENTRANCE',
    objectiveMl: 'ഇലക്ട്രോണിക്സ് ലാബ് വാതിലിനടുത്ത് (x: -25.5, y: 0.3, z: 9.0) എത്തി വാതിൽ തുറന്ന് അകത്തേക്ക് കടക്കുക.',
    objectiveEn: 'MISSION: ENTER ELECTRONICS LAB',
    target: { x: -25.5, y: 0.3, z: 9.0 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'ലാബ് വാതിൽ തുറന്നു! ഇനി അകത്തേക്ക് കയറി വർക്ക്ബെഞ്ചിലേക്ക് ചെല്ലൂ, ഞാൻ സർക്യൂട്ട് ടെസ്റ്റ് മോഡ് സജ്ജമാക്കാം.',
    dialogueEn: 'Lab door unlocked! Step inside to the workbench while I prep the oscilloscope test rig.',
  },
  {
    num: 14,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 14 / 16 • സർക്യൂട്ട് കാലിബ്രേഷൻ & വൈവ ക്വിസ്',
    titleEn: 'CHAPTER 14: CIRCUIT CALIBRATION',
    objectiveMl: 'ലാബ് ബെഞ്ചിൽ (x: -25.5, y: 0.3, z: 16.0) എത്തി Rafeek Sirajudeen സാറിനൊപ്പം ESP32 സർക്യൂട്ട് കാലിബ്രേറ്റ് ചെയ്യുക!',
    objectiveEn: 'MISSION: CALIBRATE ESP32 CIRCUIT',
    target: { x: -25.5, y: 0.3, z: 16.0 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'നമ്മൾ ലാബിൽ എത്തിക്കഴിഞ്ഞു! ഇനി നമുക്ക് ഒരുമിച്ച് 3.3 വോൾട്ട് സർക്യൂട്ട് കാലിബ്രേറ്റ് ചെയ്യാം.',
    dialogueEn: 'We made it to the lab! Let us calibrate the 3.3V ESP32 circuit together right now.',
  },
  {
    num: 15,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 15 / 16 • സിഗ്നൽ വേരിഫിക്കേഷൻ',
    titleEn: 'CHAPTER 15: PWM VERIFICATION',
    objectiveMl: 'ഓസിലോസ്കോപ്പിൽ PWM വേവ്‌ഫോം സ്ഥിരീകരിക്കാൻ ബെഞ്ചിന്റെ വശത്തേക്ക് (x: -25.5, y: 0.3, z: 21.0) നീങ്ങുക.',
    objectiveEn: 'MISSION: VERIFY OSCILLOSCOPE PWM',
    target: { x: -25.5, y: 0.3, z: 21.0 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'PWM ഫ്രീക്വൻസി കൃത്യമാണ്! അവസാന പടിയായി മെയിൻ പവർ സ്വിച്ച് ഓൺ ചെയ്ത് എക്സ്റ്റേണൽ വൈവ പൂർത്തിയാക്കാം.',
    dialogueEn: 'PWM waveform locked cleanly! Throw the main bench power switch to finish the viva.',
  },
  {
    num: 16,
    titleMl: 'ആക്ട് 3 • ഘട്ടം 16 / 16 • ഫൈനൽ വൈവ പവർ ഓൺ',
    titleEn: 'CHAPTER 16: VIVA POWER ON',
    objectiveMl: 'മെയിൻ പവർ ബെഞ്ചിൽ (x: -23.5, y: 0.3, z: 21.5) എത്തി പ്രോജക്റ്റ് പവർ ഓൺ ആക്കി വൈവ പൂർത്തിയാക്കുക!',
    objectiveEn: 'MISSION: POWER ON MAIN RIG',
    target: { x: -23.5, y: 0.3, z: 21.5 },
    speaker: 'Rafeek Sirajudeen',
    speakerEn: 'Rafeek Sirajudeen',
    dialogueMl: 'അടിപൊളി! ഓസിലോസ്കോപ്പിൽ കൃത്യമായ സിഗ്നൽ തെളിഞ്ഞു. എക്സ്റ്റേണൽ എക്സാമിനർക്ക് പ്രോജക്റ്റ് നന്നായി ഇഷ്ടപ്പെട്ടു—S+ ഗ്രേഡ് ഉറപ്പ്!',
    dialogueEn: 'Brilliant work! The oscilloscope shows a crisp waveform—external examiner approved with S+ grade!',
  },
];

export const SEASONS = {
  2: {
    titleMl: 'സീസൺ 2: കാണാതായ കോഡ്',
    titleEn: 'SEASON 2: MISSING FIRMWARE',
    route: [1, 0, 3, 2, 4, 5, 6, 7, 8, 9, 3, 10, 11, 12, 13, 15],
    beats: [
      ['Shreyas', 'അളിയാ, ഫേംവെയർ ഫയൽ ആരോ ഡിലീറ്റ് ചെയ്തു! മുറ്റത്തെ സൂചനകൾ നോക്കാം.', 'Bro, someone wiped the firmware! Check the courtyard clues fast.'],
      ['Shreyas', 'ബാക്കപ്പ് ഒന്നാം നിലയിലാണെന്ന് അബിൻ പറഞ്ഞു.', 'Abin said the backup drive is upstairs on the balcony.'],
      ['Akshay', 'പെൻഡ്രൈവിന്റെ ഒരു ഭാഗം ടാങ്കിനടുത്ത് കണ്ടവരുണ്ട്.', 'Someone spotted the flash drive near the water tower.'],
      ['Shreyas', 'കോഡ് കിട്ടി! ഇനി ലാബിൽ ഫ്ലാഷ് ചെയ്യാം.', 'Firmware recovered! Let us flash it inside the Electronics Lab.'],
    ],
  },
  3: {
    titleMl: 'സീസൺ 3: മഴക്കാല ടെക് ഫെസ്റ്റ്',
    titleEn: 'SEASON 3: MONSOON TECH FEST',
    route: [3, 4, 9, 8, 5, 6, 7, 2, 0, 1, 12, 11, 10, 13, 14, 15],
    beats: [
      ['Aliyar', 'ടെക് ഫെസ്റ്റ് ഇന്നാണ്, മഴയിൽ നമ്മുടെ സ്റ്റാളിലെ പാർട്സ് ചിതറി!', 'Tech Fest is today and the monsoon scattered our stall parts!'],
      ['Ajayan', 'ബാക്കി പാർട്സ് മുകളിലെ ബാൽക്കണി വഴിയിലാണ്.', 'Remaining parts are along the upper balcony corridor.'],
      ['Aliyar', 'പോർട്ടിക്കോ വഴി ലാബ് ഭാഗത്തേക്ക് നീങ്ങാം.', 'Cut past the portico toward the Electronics Lab wing.'],
      ['Ajayan', 'എല്ലാം കിട്ടി! റോബോട്ട് ഓൺ ചെയ്യാം.', 'All modules collected! Power up the bot in the lab.'],
    ],
  },
  4: {
    titleMl: 'സീസൺ 4: K Mon ഓപ്പറേഷൻ',
    titleEn: 'SEASON 4: K MON OPERATION',
    route: [2, 1, 12, 11, 9, 8, 5, 6, 7, 3, 4, 0, 10, 12, 13, 15],
    beats: [
      ['Haris (K Mon)', 'K Mon എത്തി മക്കളേ! നമ്മുടെ ഡ്രോൺ സ്റ്റാഫ് റൂമിൽ പോകും മുൻപ് ഭാഗങ്ങൾ എടുക്കണം.', 'K Mon is on deck! Grab the drone modules before faculty confiscates them.'],
      ['Haris (K Mon)', 'ശബ്ദമില്ലാതെ ടാങ്ക് വഴി മുകളിലേക്ക്.', 'Slip quietly past the water tower and head upstairs.'],
      ['Muhammed Ishaque', 'ചായ കുടിച്ചിട്ട് മുറ്റത്തെ ബാറ്ററി നോക്ക്.', 'Grab a tea boost and inspect the courtyard battery pack.'],
      ['Haris (K Mon)', 'ഡ്രോൺ റെഡി! ലാബിൽ ടെസ്റ്റ് ഫ്ലൈറ്റ്.', 'Drone armed! Run the flight check inside the lab.'],
    ],
  },
  5: {
    titleMl: 'സീസൺ 5: അവസാന പ്രദർശനം',
    titleEn: 'SEASON 5: FINAL EXHIBITION',
    route: [0, 2, 4, 9, 5, 7, 8, 3, 1, 6, 10, 12, 11, 13, 14, 15],
    beats: [
      ['Sabu', 'അവസാന വർഷ എക്സിബിഷൻ! പവർ ബോർഡിന്റെ ഭാഗങ്ങൾ ക്യാമ്പസിൽ പലയിടത്താണ്.', 'Final-year expo! Power board components are scattered across campus.'],
      ['Keshu', 'ഞാൻ മുകളിൽ സിഗ്നൽ കണ്ടു, വാ!', 'I spotted a telemetry ping upstairs—move!'],
      ['Sabu', 'മഴ വരുന്നു, വേഗം ലാബ് ഭാഗത്തേക്ക്.', 'Monsoon squall hitting hard—push toward the lab wing.'],
      ['Keshu', 'നമ്മൾ ഒരുമിച്ച് ജയിച്ചു! അവസാന സ്വിച്ച് ഓൺ ചെയ്യൂ.', 'Squad cleared the campus! Flip the final exhibition breaker.'],
    ],
  },
};

export const SEASON_QUIZ = {
  1: {
    questionMl: 'ശ്രദ്ധിക്കൂ! എക്സ്റ്റേണൽ എക്സാമിനർ പോർട്ടിക്കോയിൽ എത്തിക്കഴിഞ്ഞു. ഞാൻ പവർ സപ്ലൈ ക്രമീകരിക്കാം, നീ ESP32-ന്റെ ശരിയായ കണക്ഷൻ ഏതാണെന്ന് വേഗം പറയൂ!',
    questionEn: 'Hurry! The external examiner is at the portico. Tell me the correct ESP32 power & serial connection right now!',
    options: [
      {
        textMl: 'A) 3.3V റെഗുലേറ്റർ ഘടിപ്പിച്ച് TX/RX വയറുകൾ ക്രോസ് ചെയ്ത് കൊടുക്കുക (-10 സെക്കൻഡ് ബോണസ്)',
        textEn: 'A) Use 3.3V regulator and cross-connect TX/RX lines (-10s bonus)',
        correct: true,
      },
      {
        textMl: 'B) 12V പവർ നേരിട്ട് GPIO പിന്നിലേക്ക് കൊടുക്കുക',
        textEn: 'B) Feed 12V directly into a GPIO pin',
        correct: false,
      },
      {
        textMl: 'C) ഗ്രൗണ്ട് പിൻ കണക്ട് ചെയ്യാതെ വിടുക',
        textEn: 'C) Leave the GND pin disconnected',
        correct: false,
      },
    ],
  },
  2: {
    questionMl: 'ESP32-ലേക്ക് കോഡ് ഫ്ലാഷ് ചെയ്യാൻ അമർത്തുന്ന ബട്ടൺ?',
    questionEn: 'Which button is held on an ESP32 board to enter serial flashing mode?',
    options: [
      { textMl: 'A) BOOT', textEn: 'A) BOOT (-10s bonus)', correct: true },
      { textMl: 'B) VOL+', textEn: 'B) VOL+', correct: false },
      { textMl: 'C) CAPS', textEn: 'C) CAPS', correct: false },
    ],
  },
  3: {
    questionMl: 'നനഞ്ഞ സർക്യൂട്ട് കണ്ടാൽ ആദ്യം ചെയ്യേണ്ടത്?',
    questionEn: 'What is the first safety step when encountering a wet live circuit?',
    options: [
      { textMl: 'A) പവർ ഓഫ് ചെയ്യുക', textEn: 'A) Disconnect power immediately (-10s bonus)', correct: true },
      { textMl: 'B) വെള്ളം ഒഴിക്കുക', textEn: 'B) Pour more water', correct: false },
      { textMl: 'C) വോൾട്ടേജ് കൂട്ടുക', textEn: 'C) Increase supply voltage', correct: false },
    ],
  },
  4: {
    questionMl: 'ഡ്രോൺ മോട്ടോർ വേഗം നിയന്ത്രിക്കുന്നത്?',
    questionEn: 'Which signal controls brushless drone motor speed via the ESC?',
    options: [
      { textMl: 'A) PWM', textEn: 'A) PWM (-10s bonus)', correct: true },
      { textMl: 'B) HDMI', textEn: 'B) HDMI', correct: false },
      { textMl: 'C) ഫ്യൂസ്', textEn: 'C) Thermal fuse', correct: false },
    ],
  },
  5: {
    questionMl: 'LED-ക്കൊപ്പം സീരീസിൽ കറന്റ് പരിമിതപ്പെടുത്താൻ വേണ്ടത്?',
    questionEn: 'Which component is placed in series with an LED to limit current?',
    options: [
      { textMl: 'A) റെസിസ്റ്റർ', textEn: 'A) Current-limiting resistor (-10s bonus)', correct: true },
      { textMl: 'B) സ്പീക്കർ', textEn: 'B) Piezo speaker', correct: false },
      { textMl: 'C) ആന്റിന', textEn: 'C) Whip antenna', correct: false },
    ],
  },
};

export function buildSeason(n) {
  if (n === 1) return S1;
  const s = SEASONS[n];
  if (!s) return S1;
  return s.route.map((w, i) => {
    const [speaker, lineMl, lineEn] = s.beats[i >> 2];
    const t = S1[w].target;
    const meet = i % 4 === 0;
    return {
      num: i + 1,
      target: t,
      speaker,
      speakerEn: speaker,
      dialogueMl: meet ? lineMl : `സൂചന ${i + 1}/16 കിട്ടി. അടുത്ത മഞ്ഞ ബീക്കണിലേക്ക് പോകൂ.`,
      dialogueEn: meet ? lineEn : `Clue ${i + 1}/16 secured. Head to the next beacon.`,
      titleMl: `${s.titleMl} • ഘട്ടം ${i + 1} / 16`,
      titleEn: `${s.titleEn} • CH ${i + 1}/16`,
      objectiveMl: `${meet ? `${speaker}-നെ കാണുക` : 'അടുത്ത സൂചന എടുക്കുക'} (x: ${t.x}, z: ${t.z}${t.y >= 3 ? ', ഒന്നാം നില' : ''})`,
      objectiveEn: `MISSION: ${meet ? `MEET ${speaker.toUpperCase()}` : `REACH WAYPOINT ${i + 1}`}${t.y >= 3 ? ' (1ST FLOOR)' : ''}`,
    };
  });
}

export function formatTime(sec) {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = (safe % 60).toFixed(1);
  return `${String(mins).padStart(2, '0')}:${rem.padStart(4, '0')}`;
}

export function computeScoreAndRank(timeSec, penalties) {
  const score = Math.max(2500, Math.round(12500 - timeSec * 6.5 - penalties * 350));
  let rank = 'B';
  if (score >= 7800) rank = 'S+';
  else if (score >= 6500) rank = 'S';
  else if (score >= 5000) rank = 'A';
  return { score, rank };
}

export function renderQuizModal(questionEl, optionsEl, season, hudLang, onAnswer) {
  const q = SEASON_QUIZ[season] || SEASON_QUIZ[1];
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  questionEl.textContent = hudLang === 'ml' ? q.questionMl : q.questionEn;
  optionsEl.textContent = '';

  shuffled.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-opt-btn';
    btn.textContent = hudLang === 'ml' ? opt.textMl : opt.textEn;
    btn.addEventListener('click', () => onAnswer(Boolean(opt.correct)));
    optionsEl.appendChild(btn);
  });
}

export function triggerGadget(kind, ctx) {
  const { gadgets, facultyNPCs, playerState, playerIdentity } = ctx;
  if (kind === 'squad') {
    if (gadgets.squad <= 0) return null;
    gadgets.squad--;
    sfx.playBoost();
    facultyNPCs.forEach((f) => {
      f.distractedTimer = 8.0;
    });
    return {
      speaker: 'Squad Assist',
      msgMl: 'അബിൻ, ഇസ്ഹാക്ക്, ബിബിൻ, അക്ഷയ് എന്നിവർ അധ്യാപകരുടെ ശ്രദ്ധ 8 സെക്കൻഡ് തിരിച്ചുവിട്ടു!',
      msgEn: 'Abin and squad distracted nearby faculty patrols for 8 seconds!',
    };
  }
  if (kind === 'phone') {
    if (gadgets.phone <= 0) return null;
    gadgets.phone--;
    sfx.playBoost();
    ctx.setCctvDisabledTimer(15.0);
    return {
      speaker: getDisplayName(playerIdentity),
      msgMl: 'സ്മാർട്ട്ഫോൺ വഴി ക്യാമ്പസിലെ CCTV സിഗ്നലുകൾ 15 സെക്കൻഡ് ജാം ചെയ്തു!',
      msgEn: 'ESP32 Wi-Fi deauth jammed faculty patrol detection for 15 seconds!',
    };
  }
  if (kind === 'buzzer') {
    if (gadgets.buzzer <= 0) return null;
    gadgets.buzzer--;
    sfx.playCollect();
    facultyNPCs.forEach((f) => {
      if (Math.hypot(f.root.position.x - playerState.x, f.root.position.z - playerState.z) < 16) {
        f.distractedTimer = 6.5;
      }
    });
    return {
      speaker: 'Piezo Buzzer',
      msgMl: 'ഉച്ചത്തിലുള്ള ബസർ ശബ്ദം കേട്ട് അടുത്തുള്ള സ്റ്റാഫുകൾ മറ്റൊരു ഭാഗത്തേക്ക് തിരിഞ്ഞു!',
      msgEn: 'Piezo buzzer decoy drew nearby faculty patrols away!',
    };
  }
  return null;
}

export function handleChapterObjectiveReach(engine) {
  const ch = engine.chapters[engine.currentChapterIdx];
  if (!ch) return false;
  const dist = Math.hypot(engine.playerState.x - ch.target.x, engine.playerState.z - ch.target.z);
  const dy = Math.abs(engine.playerState.y - ch.target.y);
  if (dist >= 4.5 || dy >= 2.5) return false;

  sfx.playCollect();
  engine.showDialogue({
    speaker: ch.speakerEn,
    msgMl: ch.dialogueMl,
    msgEn: ch.dialogueEn,
  });
  narrator.speak(ch.dialogueMl);

  if (engine.currentChapterIdx === 12 && engine.world.labEntranceDoor && !engine.world.labEntranceDoor.open) {
    engine.world.labEntranceDoor.open = true;
    engine.world.labEntranceDoor.target = engine.world.labEntranceDoor.openAngle;
  }

  if (engine.currentChapterIdx === 2) {
    engine.speedBoostTimer = 18.0;
  }

  if (engine.currentChapterIdx === 13) {
    engine.openVivaQuiz();
    return true;
  }

  if (engine.currentChapterIdx < engine.chapters.length - 1) {
    engine.setChapter(engine.currentChapterIdx + 1);
  } else {
    engine.finishSpeedrun();
  }
  return true;
}
