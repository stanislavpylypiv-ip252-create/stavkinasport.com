const matches = [
    { id: 1, team1: "NAVI", team2: "FaZe Clan", game: "CS2", tourney: "IEM Katowice", live: true, odds: [1.85, 2.10] },
    { id: 2, team1: "G2 Esports", team2: "Vitality", game: "CS2", tourney: "BLAST Premier", live: false, odds: [2.30, 1.65] },
    { id: 3, team1: "Team Spirit", team2: "MOUZ", game: "CS2", tourney: "EPL Season 21", live: false, odds: [1.50, 2.60] },
    { id: 4, team1: "Liquid", team2: "OG", game: "Dota 2", tourney: "The International", live: true, odds: [1.90, 1.90] },
    { id: 5, team1: "Fnatic", team2: "LOUD", game: "Valorant", tourney: "VCT Masters", live: false, odds: [1.40, 2.85] }
];

const analyticsData = [
    { 
        team: "NAVI", winrate: "68%", form: ['W','W','L','W','W'], forecast: "Високий шанс перемоги завдяки поточній формі снайпера.",
        recent: [ {vs: "G2 Esports", res: "W", score: "2-0"}, {vs: "Vitality", res: "L", score: "1-2"}, {vs: "MOUZ", res: "W", score: "2-1"} ]
    },
    { 
        team: "FaZe Clan", winrate: "55%", form: ['L','W','W','L','L'], forecast: "Команда на спаді, можливі проблеми з маппулом на Anubis.",
        recent: [ {vs: "Team Spirit", res: "L", score: "0-2"}, {vs: "Liquid", res: "W", score: "2-0"}, {vs: "Astralis", res: "L", score: "1-2"} ]
    }
];

const casesData = [
    { id: 'c1', name: 'ПІСТОЛЕТНИЙ КЕЙС', price: 100, iconType: 'fa-gun', color: '#3b82f6', items: [
        { name: 'Glock-18 | Fade', rarity: 'rare', val: 50 }, 
        { name: 'USP-S | Kill Confirmed', rarity: 'mythical', val: 120 }, 
        { name: 'Desert Eagle | Blaze', rarity: 'legendary', val: 300 }
    ]},
    { id: 'c2', name: 'ШТУРМОВИЙ КЕЙС', price: 500, iconType: 'fa-crosshairs', color: '#d946ef', items: [
        { name: 'M4A1-S | Cyrex', rarity: 'rare', val: 200 }, 
        { name: 'AK-47 | Redline', rarity: 'mythical', val: 600 }, 
        { name: 'AWP | Asiimov', rarity: 'legendary', val: 1500 }
    ]},
    { id: 'c3', name: 'НОЖОВИЙ КЕЙС', price: 2000, iconType: 'fa-burst', color: '#f59e0b', items: [
        { name: 'Gut Knife | Doppler', rarity: 'mythical', val: 1800 }, 
        { name: 'Karambit | Fade', rarity: 'legendary', val: 4000 }, 
        { name: 'Butterfly Knife | Lore', rarity: 'arcana', val: 10000 }
    ]}
];

const rarities = { common: '#b0c3d9', rare: '#3b82f6', mythical: '#8b5cf6', legendary: '#d946ef', arcana: '#f59e0b' };