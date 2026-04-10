const rarities = { 
    common: 'var(--rarity-common)', 
    rare: 'var(--rarity-rare)', 
    mythical: 'var(--rarity-mythical)', 
    legendary: 'var(--rarity-legendary)', 
    arcana: 'var(--rarity-arcana)' 
};

const matches = [
    { id: 1, team1: "NAVI", team2: "FaZe Clan", game: "CS2", tourney: "IEM Katowice", live: true, odds: [1.85, 2.10] },
    { id: 2, team1: "G2 Esports", team2: "Vitality", game: "CS2", tourney: "BLAST Premier", live: false, odds: [2.30, 1.65] },
    { id: 3, team1: "Team Spirit", team2: "MOUZ", game: "CS2", tourney: "EPL Season 21", live: false, odds: [1.50, 2.60] },
    { id: 4, team1: "Liquid", team2: "OG", game: "Dota 2", tourney: "The International", live: true, odds: [1.90, 1.90] },
    { id: 5, team1: "Fnatic", team2: "LOUD", game: "Valorant", tourney: "VCT Masters", live: false, odds: [1.40, 2.85] }
];

const analyticsData = [
    { 
        team: "NAVI", winrate: "68%", form: ['W','W','L','W','W'], forecast: "Високий шанс перемоги.",
        recent: [ {vs: "G2 Esports", res: "W", score: "2-0"}, {vs: "Vitality", res: "L", score: "1-2"} ]
    },
    { 
        team: "FaZe Clan", winrate: "55%", form: ['L','W','W','L','L'], forecast: "Команда на спаді.",
        recent: [ {vs: "Team Spirit", res: "L", score: "0-2"}, {vs: "Liquid", res: "W", score: "2-0"} ]
    }
];

const casesData = [
    { 
        id: 'c1', name: 'ПІСТОЛЕТНИЙ КЕЙС', price: 100, image: 'https://cdn-icons-png.flaticon.com/128/265/265948.png', iconType: 'fa-gun', 
        items: [
            { name: 'Glock-18 | Fade', rarity: 'rare', val: 50 }, 
            { name: 'USP-S | Kill Confirmed', rarity: 'mythical', val: 120 }, 
            { name: 'Desert Eagle | Blaze', rarity: 'legendary', val: 300 }
        ] 
    },
    { 
        id: 'c2', name: 'ШТУРМОВИЙ КЕЙС', price: 500, image: 'https://cdn-icons-png.flaticon.com/128/4810/4810861.png', iconType: 'fa-crosshairs', 
        items: [
            { name: 'M4A1-S | Cyrex', rarity: 'rare', val: 200 }, 
            { name: 'AK-47 | Redline', rarity: 'mythical', val: 600 }, 
            { name: 'AWP | Asiimov', rarity: 'legendary', val: 1500 }
        ] 
    }
];
