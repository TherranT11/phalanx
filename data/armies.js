/*
 * The armies on the map in 1900: whose they are, what their name plates say, their units, and where
 * they stand as [longitude, latitude]. Units are counted by quality: [elite, veteran, standard,
 * conscript]. They are what a nation could field in a war, judged so that a small one holds out for some seasons.
 */
{
  const army = (nation, name, plate, units, at) => ({ nation, name, plate, units, at });
  window.CONTENT.armies = [
    // The great powers
    army('germany', 'Army of Berlin', 'ARMEE BERLIN', [1, 2, 2, 0], [14.6, 52.75]),
    army('germany', 'Army of East Prussia', 'ARMEE OSTPREUSSEN', [0, 1, 3, 0], [21.2, 54.1]),
    army('germany', 'Army of the Rhine', 'RHEINARMEE', [1, 2, 4, 0], [8.6, 49.3]),
    army('germany', 'Royal Bavarian Army', 'BAYER. ARMEE', [0, 1, 2, 0], [11.9, 48.6]),
    army('france', 'Army of Paris', 'ARMÉE DE PARIS', [0, 1, 5, 1], [0.6, 48.1]),
    army('france', 'Army of the East', 'ARMÉE DE L’EST', [1, 2, 5, 1], [5, 48.2]),
    army('france', 'Army of the Alps', 'ARMÉE DES ALPES', [0, 2, 3, 0], [6, 45]),
    army('britain', 'Home Army', 'HOME ARMY', [1, 1, 3, 0], [-0.2, 52.2]),
    army('britain', 'Army in Ireland', 'ARMY IN IRELAND', [0, 1, 1, 0], [-7.6, 52.9]),
    army('russia', 'Army of Warsaw', 'WARSAW ARMY', [0, 0, 2, 8], [22.8, 51.2]),
    army('russia', 'Army of Vilna', 'VILNA ARMY', [0, 0, 1, 7], [26.6, 54.5]),
    army('russia', 'Army of Kiev', 'KIEV ARMY', [0, 0, 1, 7], [28.4, 50]),
    army('russia', 'Army of Saint Petersburg', 'IMPERIAL GUARD', [1, 0, 2, 3], [31.8, 58.6]),
    army('russia', 'Army of the Caucasus', 'CAUCASUS ARMY', [0, 0, 1, 4], [43.3, 42.3]),
    army('austria', 'Army of Vienna', 'K.u.K. WIEN', [0, 1, 4, 0], [16.7, 48.6]),
    army('austria', 'Army of Galicia', 'K.u.K. GALIZIEN', [0, 0, 2, 2], [25.1, 49.2]),
    army('austria', 'Royal Hungarian Honvéd', 'K.u. HONVÉD', [0, 0, 2, 1], [20.6, 47]),
    army('italy', 'Army of the North', 'ESERCITO NORD', [0, 1, 3, 2], [10.9, 45.2]),
    army('italy', 'Army of Rome', 'ESERCITO ROMA', [0, 0, 2, 2], [13.1, 42.1]),
    army('ottoman', 'First Army', 'I. ORDU', [0, 1, 3, 4], [30.8, 40.6]),
    army('ottoman', 'Fifth Army', 'V. ORDU', [0, 0, 2, 3], [36.8, 33.9]),
    army('spain', 'Army of Castile', 'EJÉRCITO DE CASTILLA', [0, 0, 2, 2], [-5.3, 40.2]),
    army('spain', 'Army of Catalonia', 'EJÉRCITO DE CATALUÑA', [0, 0, 1, 1], [0.6, 41.6]),
    // Everyone else
    army('portugal', 'Portuguese Army', 'EXÉRCITO', [0, 0, 1, 2], [-8.2, 39.4]),
    army('belgium', 'Belgian Army', 'ARMÉE BELGE', [0, 0, 2, 2], [4, 51.1]),
    army('netherlands', 'Dutch Army', 'LANDMACHT', [0, 0, 2, 1], [6.3, 52.2]),
    army('luxembourg', 'Volunteer Company', 'VOLONTAIRES', [0, 0, 1, 0], [6.05, 49.95]),
    army('switzerland', 'Swiss Army', 'SCHWEIZER ARMEE', [0, 1, 2, 2], [9, 46.9]),
    army('denmark', 'Danish Army', 'HÆREN', [0, 0, 1, 2], [9.4, 55.9]),
    army('sweden', 'Swedish Army', 'ARMÉN', [0, 0, 3, 2], [16.3, 59.3]),
    army('romania', 'Romanian Army', 'ARMATA', [0, 0, 3, 3], [24.6, 44.5]),
    army('serbia', 'Serbian Army', 'VOJSKA', [0, 0, 2, 2], [21.5, 43.8]),
    army('montenegro', 'Montenegrin Army', 'CRNOGORSKA', [0, 1, 0, 2], [19.2, 42.9]),
    army('bulgaria', 'Bulgarian Army', 'BULGARSKA', [0, 1, 3, 2], [24.8, 42.6]),
    army('greece', 'Hellenic Army', 'HELLENIC ARMY', [0, 0, 1, 3], [22.3, 39.3]),
    army('crete', 'Cretan Gendarmerie', 'GENDARMERIE', [0, 0, 1, 0], [24.9, 35.2]),
    army('algeria', 'XIX Army Corps', '19E CORPS', [0, 2, 1, 0], [4.6, 35.9]),
    army('tunisia', 'Occupation Division', 'DIV. TUNISIE', [0, 0, 2, 0], [9.3, 35.9]),
    army('egypt', 'Egyptian Army', 'EGYPTIAN ARMY', [0, 1, 1, 1], [30.2, 30.2]),
    army('morocco', 'Army of the Sultan', 'MAKHZEN', [0, 0, 0, 4], [-5.9, 33.9]),
    army('persia', 'Cossack Brigade', 'COSSACK BRIGADE', [0, 0, 1, 3], [50.3, 35.4]),
    army('kuwait', 'Guard of the Sheikh', 'SHEIKH’S GUARD', [0, 0, 0, 1], [47.5, 29.3])
  ];
}

/*
 * What the soldiers of each nation wear: the colours of cap, coat and trousers, and whether the cap
 * is a spiked helmet. Austria-Hungary has pictures of its own.
 */
{
  const wears = (cap, coat, trousers, spike = false) => ({ cap, coat, trousers, spike });
  window.CONTENT.uniforms = {
    germany: wears('#3a3a42', '#3d5680', '#464956', true),
    france: wears('#c8453c', '#4a5f8f', '#c8453c'),
    britain: wears('#c9ad78', '#c9ad78', '#c9ad78'),
    russia: wears('#e8e4d6', '#55775a', '#46604b'),
    italy: wears('#3f5584', '#3f5584', '#93a7c2'),
    ottoman: wears('#cc3d3a', '#41557f', '#41557f'),
    spain: wears('#dcd8cb', '#4a639b', '#c4483f'),
    portugal: wears('#3f4f73', '#3f4f73', '#5d6a86'),
    belgium: wears('#34384a', '#45557d', '#8b96a8'),
    netherlands: wears('#3a4568', '#41507c', '#7b8aa8'),
    luxembourg: wears('#3f4964', '#566a94', '#6f7788'),
    switzerland: wears('#3d4862', '#4d5d88', '#7c8798'),
    denmark: wears('#4a5f92', '#46557f', '#8fb0d0'),
    sweden: wears('#3c4c76', '#4a62a0', '#4a62a0'),
    romania: wears('#5d5a50', '#8a7a5c', '#8f8f90'),
    serbia: wears('#4f6b9a', '#4f6b9a', '#3f4f70'),
    montenegro: wears('#b8403a', '#e6e0cf', '#4a639b'),
    bulgaria: wears('#7b6a4c', '#8c7350', '#6d5a40'),
    greece: wears('#4868a8', '#4868a8', '#9db4d4'),
    crete: wears('#3c4a66', '#3c4a66', '#3c4a66'),
    algeria: wears('#cc453c', '#4d6aa6', '#ddd3bc'),
    tunisia: wears('#cc453c', '#7fa3cf', '#ddd3bc'),
    egypt: wears('#cc3d3a', '#e9e5d8', '#e9e5d8'),
    morocco: wears('#cc3d3a', '#c0504a', '#e6dfcc'),
    persia: wears('#4a4238', '#5c6a8c', '#4a5068'),
    kuwait: wears('#eee8d8', '#d9cba6', '#eee8d8')
  };
}

/*
 * The pictures. Soldiers: eight views side by side, turning clockwise from north-west, each `w` by
 * `h`. Officers: one view. `foot` is the point in a picture that stands on the ground, and `tall`
 * how high the man is in it. Pictures to be coloured have the man in white, and below him, in rows,
 * his cap, his coat, his trousers and a spike. `flag` is the hole for the officer's flag: its left
 * edge, and how far down it starts and ends in each column of pixels.
 */
(() => {
  const flag = {
    x: 8,
    top: [17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 18, 18, 18, 17, 17, 16, 15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13],
    bottom: [45, 46, 46, 46, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 46, 46, 46, 45, 45, 44, 44, 43, 43, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42]
  };

  window.CONTENT.looks = {
    ottoman: {
      soldier: { src: 'images/ottoman-infantry.png', w: 132, h: 140, foot: [66, 135], tall: 120 },
      officer: { src: 'images/ottoman-officer.png', w: 93, h: 94, foot: [65, 92], tall: 65, flag }
    },
    austria: {
      soldier: { src: 'images/austrian-infantry.png', w: 132, h: 128, foot: [66, 123], tall: 120 },
      officer: { src: 'images/austrian-officer.png', w: 93, h: 94, foot: [65, 92], tall: 65 }
    },
    others: {
      soldier: { src: 'images/infantry.png', w: 132, h: 140, foot: [66, 135], tall: 120 },
      officer: {
        src: 'images/officer.png', w: 93, h: 94, foot: [65, 92], tall: 65,
        flag
      }
    }
  };
})();
