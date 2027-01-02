/* Poke'Catch combat estimates based on the public v0.6.422 browser build fee7176d66 (app.6dc1e3bcd9.js, 2027-01-02). */
(function (root) {
  "use strict";

  const TABLES = {"dex":{"1":{"t":["grass","poison"],"b":[45,49,49,65,65,45],"m":[[1,"tackle"],[1,"growl"],[6,"vine-whip"],[6,"growth"],[9,"leech-seed"],[12,"razor-leaf"],[16,"acid-spray"],[20,"magical-leaf"],[24,"sweet-scent"],[25,"venoshock"],[27,"synthesis"],[30,"poison-powder"],[30,"worry-seed"],[34,"sleep-powder"],[38,"seed-bomb"],[43,"take-down"],[48,"giga-drain"],[52,"grass-pledge"],[56,"sludge-bomb"],[65,"power-whip"],[85,"double-edge"],[89,"solar-beam"],[93,"leaf-storm"]],"l":0},"2":{"t":["grass","poison"],"b":[60,62,63,80,80,60],"m":[[1,"tackle"],[1,"growl"],[5,"vine-whip"],[6,"growth"],[9,"leech-seed"],[12,"razor-leaf"],[17,"acid-spray"],[21,"magical-leaf"],[25,"venoshock"],[30,"poison-powder"],[30,"sweet-scent"],[35,"sleep-powder"],[35,"synthesis"],[39,"seed-bomb"],[40,"worry-seed"],[43,"take-down"],[48,"giga-drain"],[53,"grass-pledge"],[57,"sludge-bomb"],[65,"double-edge"],[85,"power-whip"],[89,"solar-beam"],[93,"leaf-storm"]],"l":0},"3":{"t":["grass","poison"],"b":[80,82,83,100,100,80],"m":[[1,"tackle"],[1,"growl"],[5,"vine-whip"],[6,"growth"],[9,"leech-seed"],[12,"razor-leaf"],[17,"acid-spray"],[22,"magical-leaf"],[26,"venoshock"],[30,"poison-powder"],[30,"sweet-scent"],[35,"sleep-powder"],[37,"synthesis"],[40,"seed-bomb"],[44,"petal-blizzard"],[44,"worry-seed"],[48,"take-down"],[53,"poison-jab"],[57,"giga-drain"],[61,"grass-pledge"],[66,"sludge-bomb"],[71,"power-whip"],[85,"double-edge"],[89,"petal-dance"],[94,"solar-beam"],[99,"leaf-storm"]],"l":0},"4":{"t":["fire"],"b":[39,52,43,60,50,65],"m":[[1,"scratch"],[1,"growl"],[6,"ember"],[8,"smokescreen"],[12,"dragon-breath"],[15,"leer"],[16,"metal-claw"],[21,"flame-charge"],[26,"incinerate"],[28,"scary-face"],[30,"fury-swipes"],[34,"slash"],[39,"flamethrower"],[44,"inferno"],[64,"fire-blast"],[84,"overheat"]],"l":0},"5":{"t":["fire"],"b":[58,64,58,80,65,80],"m":[[1,"scratch"],[1,"growl"],[6,"ember"],[8,"smokescreen"],[12,"dragon-breath"],[15,"leer"],[16,"metal-claw"],[20,"incinerate"],[25,"fury-swipes"],[29,"slash"],[33,"flamethrower"],[37,"scary-face"],[50,"inferno"],[65,"fire-blast"],[85,"overheat"]],"l":0},"6":{"t":["fire","flying"],"b":[78,84,78,109,85,100],"m":[[1,"scratch"],[1,"growl"],[5,"ember"],[8,"smokescreen"],[12,"dragon-breath"],[15,"leer"],[16,"metal-claw"],[20,"incinerate"],[25,"fury-swipes"],[30,"slash"],[34,"flamethrower"],[39,"scary-face"],[44,"dragon-claw"],[50,"air-slash"],[55,"shadow-claw"],[65,"inferno"],[70,"hurricane"],[74,"fire-blast"],[85,"overheat"]],"l":0},"7":{"t":["water"],"b":[44,48,65,50,64,43],"m":[[1,"tackle"],[1,"tail-whip"],[5,"water-gun"],[6,"withdraw"],[10,"rapid-spin"],[15,"bite"],[18,"protect"],[19,"water-pulse"],[21,"rain-dance"],[23,"bubble-beam"],[27,"shell-smash"],[28,"aqua-tail"],[30,"iron-defense"],[36,"headbutt"],[56,"hydro-pump"],[76,"wave-crash"],[85,"skull-bash"]],"l":0},"8":{"t":["water"],"b":[59,63,80,65,80,58],"m":[[1,"tackle"],[1,"tail-whip"],[5,"water-gun"],[6,"withdraw"],[9,"rapid-spin"],[14,"bite"],[19,"water-pulse"],[20,"protect"],[23,"bubble-beam"],[25,"rain-dance"],[30,"aqua-tail"],[35,"shell-smash"],[36,"headbutt"],[40,"iron-defense"],[56,"hydro-pump"],[76,"skull-bash"],[85,"wave-crash"]],"l":0},"9":{"t":["water"],"b":[79,83,100,85,105,78],"m":[[1,"tackle"],[1,"tail-whip"],[6,"water-gun"],[6,"withdraw"],[10,"rapid-spin"],[14,"bite"],[19,"water-pulse"],[20,"protect"],[24,"bubble-beam"],[25,"rain-dance"],[30,"aqua-tail"],[35,"shell-smash"],[36,"headbutt"],[41,"flash-cannon"],[42,"iron-defense"],[56,"hydro-pump"],[76,"skull-bash"],[85,"wave-crash"]],"l":0},"10":{"t":["bug"],"b":[45,30,35,20,20,45],"m":[[1,"tackle"],[1,"string-shot"],[9,"bug-bite"]],"l":0},"11":{"t":["bug"],"b":[50,20,55,25,25,30],"m":[[1,"tackle"],[1,"string-shot"],[7,"harden"],[9,"bug-bite"]],"l":0},"12":{"t":["bug","flying"],"b":[60,45,50,90,80,70],"m":[[1,"tackle"],[1,"string-shot"],[5,"supersonic"],[7,"harden"],[9,"confusion"],[14,"bug-bite"],[18,"poison-powder"],[20,"whirlwind"],[22,"stun-spore"],[27,"sleep-powder"],[28,"safeguard"],[32,"struggle-bug"],[36,"psybeam"],[36,"tailwind"],[37,"captivate"],[40,"gust"],[40,"rage-powder"],[44,"quiver-dance"],[45,"silver-wind"],[50,"air-slash"],[54,"bug-buzz"],[58,"hurricane"]],"l":0},"13":{"t":["bug","poison"],"b":[40,35,30,20,20,50],"m":[[1,"poison-sting"],[1,"string-shot"],[9,"bug-bite"]],"l":0},"14":{"t":["bug","poison"],"b":[45,25,50,25,25,35],"m":[[1,"poison-sting"],[1,"string-shot"],[7,"harden"],[9,"bug-bite"]],"l":0},"15":{"t":["bug","poison"],"b":[65,90,40,45,80,75],"m":[[1,"poison-sting"],[1,"string-shot"],[6,"twineedle"],[7,"harden"],[11,"bug-bite"],[14,"laser-focus"],[15,"fury-attack"],[19,"pursuit"],[20,"focus-energy"],[24,"venoshock"],[29,"assurance"],[29,"toxic-spikes"],[33,"u-turn"],[37,"x-scissor"],[38,"agility"],[41,"endeavor"],[42,"poison-jab"],[55,"outrage"]],"l":0},"16":{"t":["normal","flying"],"b":[40,45,40,35,35,56],"m":[[1,"tackle"],[5,"sand-attack"],[9,"gust"],[9,"mirror-move"],[15,"swift"],[17,"whirlwind"],[20,"pluck"],[24,"twister"],[25,"feather-dance"],[29,"agility"],[29,"razor-wind"],[34,"headbutt"],[37,"roost"],[41,"tailwind"],[45,"fly"],[49,"take-down"],[65,"double-edge"],[85,"sky-attack"]],"l":0},"17":{"t":["normal","flying"],"b":[63,60,55,50,50,71],"m":[[1,"tackle"],[5,"sand-attack"],[9,"gust"],[9,"mirror-move"],[15,"swift"],[17,"whirlwind"],[20,"pluck"],[25,"twister"],[27,"feather-dance"],[29,"razor-wind"],[32,"agility"],[33,"headbutt"],[42,"roost"],[45,"fly"],[47,"tailwind"],[49,"take-down"],[65,"hurricane"],[85,"double-edge"],[90,"sky-attack"]],"l":0},"18":{"t":["normal","flying"],"b":[83,80,75,70,70,101],"m":[[1,"tackle"],[5,"sand-attack"],[9,"gust"],[9,"mirror-move"],[15,"swift"],[17,"whirlwind"],[19,"pluck"],[24,"twister"],[27,"feather-dance"],[29,"razor-wind"],[32,"agility"],[44,"roost"],[45,"fly"],[50,"tailwind"],[50,"take-down"],[65,"hurricane"],[85,"double-edge"],[89,"sky-attack"]],"l":0},"19":{"t":["normal"],"b":[30,56,35,25,35,72],"m":[[1,"tackle"],[1,"tail-whip"],[7,"focus-energy"],[10,"bite"],[13,"laser-focus"],[15,"cut"],[19,"take-down"],[24,"crunch"],[29,"super-fang"],[34,"endeavor"],[48,"double-edge"],[68,"skull-bash"]],"l":0},"20":{"t":["normal"],"b":[55,81,60,50,70,97],"m":[[1,"tackle"],[1,"tail-whip"],[7,"focus-energy"],[10,"bite"],[13,"laser-focus"],[15,"cut"],[19,"take-down"],[20,"scary-face"],[24,"crunch"],[34,"super-fang"],[44,"endeavor"],[54,"double-edge"],[74,"skull-bash"]],"l":0},"21":{"t":["normal","flying"],"b":[40,60,30,31,31,70],"m":[[1,"growl"],[1,"peck"],[4,"leer"],[8,"assurance"],[13,"fury-attack"],[18,"aerial-ace"],[19,"mirror-move"],[22,"take-down"],[25,"agility"],[29,"focus-energy"],[32,"roost"],[36,"drill-peck"],[45,"fly"],[65,"double-edge"],[85,"sky-attack"]],"l":0},"22":{"t":["normal","flying"],"b":[65,90,65,61,61,100],"m":[[1,"growl"],[1,"peck"],[4,"leer"],[8,"assurance"],[12,"fury-attack"],[17,"aerial-ace"],[19,"mirror-move"],[23,"take-down"],[27,"agility"],[32,"focus-energy"],[36,"roost"],[41,"drill-peck"],[45,"drill-run"],[50,"fly"],[65,"double-edge"],[85,"sky-attack"]],"l":0},"23":{"t":["poison"],"b":[35,60,44,40,54,55],"m":[[1,"wrap"],[1,"leer"],[6,"poison-sting"],[10,"bite"],[14,"glare"],[17,"screech"],[19,"poison-tail"],[24,"poison-jab"],[25,"stockpile"],[25,"spit-up"],[25,"swallow"],[28,"slam"],[33,"mud-bomb"],[36,"gastro-acid"],[38,"toxic"],[41,"haze"],[44,"coil"],[53,"gunk-shot"],[85,"belch"]],"l":0},"24":{"t":["poison"],"b":[60,95,69,65,79,80],"m":[[1,"wrap"],[1,"leer"],[6,"poison-sting"],[11,"bite"],[15,"glare"],[17,"screech"],[19,"crunch"],[24,"poison-tail"],[27,"stockpile"],[27,"spit-up"],[27,"swallow"],[29,"poison-jab"],[33,"slam"],[38,"mud-bomb"],[43,"toxic"],[44,"gastro-acid"],[51,"haze"],[53,"gunk-shot"],[56,"coil"],[85,"belch"]],"l":0},"25":{"t":["electric"],"b":[35,55,40,50,50,90],"m":[[1,"tail-whip"],[1,"thunder-shock"],[4,"play-nice"],[5,"thunder-wave"],[5,"growl"],[8,"double-team"],[10,"quick-attack"],[14,"sweet-kiss"],[16,"nasty-plot"],[18,"double-kick"],[20,"charm"],[23,"electro-ball"],[24,"agility"],[28,"charge-beam"],[32,"electroweb"],[36,"shock-wave"],[40,"light-screen"],[41,"spark"],[46,"swift"],[50,"slam"],[54,"thunder-punch"],[59,"thunderbolt"],[64,"wild-charge"],[68,"iron-tail"],[72,"thunder"],[85,"zap-cannon"]],"l":0},"26":{"t":["electric"],"b":[60,90,55,90,80,110],"m":[[1,"tail-whip"],[1,"thunder-shock"],[4,"play-nice"],[5,"thunder-punch"],[5,"growl"],[8,"double-team"],[10,"thunder-wave"],[15,"thunderbolt"],[16,"nasty-plot"],[19,"quick-attack"],[20,"charm"],[23,"sweet-kiss"],[24,"agility"],[28,"double-kick"],[33,"electro-ball"],[37,"swift"],[40,"light-screen"],[41,"slam"],[48,"iron-tail"],[65,"thunder"],[85,"zap-cannon"]],"l":0},"27":{"t":["ground"],"b":[50,75,85,20,30,40],"m":[[1,"scratch"],[1,"defense-curl"],[5,"poison-sting"],[6,"sand-attack"],[9,"rollout"],[14,"fury-cutter"],[19,"magnitude"],[23,"rapid-spin"],[24,"protect"],[27,"bulldoze"],[27,"agility"],[32,"fury-swipes"],[37,"slash"],[39,"swords-dance"],[41,"stomping-tantrum"],[42,"sandstorm"],[45,"dig"],[50,"gyro-ball"],[56,"earthquake"]],"l":0},"28":{"t":["ground"],"b":[75,100,110,45,55,65],"m":[[1,"scratch"],[1,"defense-curl"],[6,"poison-sting"],[6,"sand-attack"],[10,"rollout"],[14,"fury-cutter"],[19,"magnitude"],[24,"rapid-spin"],[24,"protect"],[27,"agility"],[28,"bulldoze"],[32,"fury-swipes"],[37,"stomping-tantrum"],[42,"drill-run"],[46,"slash"],[50,"crush-claw"],[51,"swords-dance"],[55,"gyro-ball"],[56,"sandstorm"],[65,"earthquake"]],"l":0},"29":{"t":["poison"],"b":[55,47,52,40,40,41],"m":[[1,"poison-sting"],[1,"growl"],[6,"tackle"],[10,"tail-whip"],[15,"venoshock"],[19,"fury-swipes"],[20,"toxic-spikes"],[25,"double-kick"],[30,"super-fang"],[35,"bite"],[35,"helping-hand"],[39,"poison-jab"],[43,"toxic"],[43,"captivate"],[45,"flatter"],[50,"crunch"],[55,"earth-power"]],"l":0},"30":{"t":["poison"],"b":[70,62,67,55,55,56],"m":[[1,"poison-sting"],[1,"growl"],[5,"tackle"],[10,"tail-whip"],[15,"fury-swipes"],[20,"venoshock"],[22,"toxic-spikes"],[27,"super-fang"],[31,"double-kick"],[36,"poison-jab"],[41,"bite"],[43,"helping-hand"],[43,"captivate"],[50,"toxic"],[56,"crunch"],[57,"flatter"],[71,"earth-power"]],"l":0},"31":{"t":["poison","ground"],"b":[90,92,87,75,85,76],"m":[[1,"poison-sting"],[1,"growl"],[5,"tackle"],[10,"tail-whip"],[15,"mud-slap"],[20,"sand-tomb"],[22,"toxic-spikes"],[25,"mud-shot"],[29,"venoshock"],[34,"fury-swipes"],[39,"bulldoze"],[43,"body-slam"],[43,"helping-hand"],[43,"captivate"],[47,"super-fang"],[52,"double-kick"],[57,"stomping-tantrum"],[57,"flatter"],[61,"dig"],[65,"poison-jab"],[70,"bite"],[75,"high-horsepower"],[79,"toxic"],[83,"crunch"],[88,"earthquake"],[93,"superpower"]],"l":0},"32":{"t":["poison"],"b":[46,57,40,40,40,50],"m":[[1,"poison-sting"],[1,"leer"],[6,"tackle"],[10,"peck"],[10,"focus-energy"],[15,"venoshock"],[20,"fury-attack"],[20,"toxic-spikes"],[25,"double-kick"],[27,"horn-drill"],[30,"horn-attack"],[35,"helping-hand"],[40,"toxic"],[43,"captivate"],[45,"flatter"],[45,"sludge-bomb"],[50,"poison-jab"],[55,"earth-power"]],"l":0},"33":{"t":["poison"],"b":[61,72,57,55,55,65],"m":[[1,"poison-sting"],[1,"leer"],[6,"tackle"],[10,"peck"],[10,"focus-energy"],[15,"fury-attack"],[20,"venoshock"],[22,"toxic-spikes"],[27,"horn-drill"],[29,"double-kick"],[36,"horn-attack"],[43,"helping-hand"],[43,"captivate"],[45,"sludge-bomb"],[50,"toxic"],[57,"flatter"],[64,"poison-jab"],[71,"earth-power"]],"l":0},"34":{"t":["poison","ground"],"b":[81,102,77,85,75,85],"m":[[1,"poison-sting"],[1,"leer"],[6,"tackle"],[10,"focus-energy"],[11,"peck"],[15,"mud-slap"],[19,"sand-tomb"],[22,"toxic-spikes"],[24,"mud-shot"],[27,"horn-drill"],[29,"fury-attack"],[33,"venoshock"],[37,"bulldoze"],[42,"double-kick"],[43,"helping-hand"],[43,"captivate"],[47,"stomping-tantrum"],[51,"dig"],[55,"poison-jab"],[57,"flatter"],[60,"horn-attack"],[65,"high-horsepower"],[69,"toxic"],[74,"earthquake"],[85,"megahorn"],[89,"thrash"]],"l":0},"35":{"t":["fairy"],"b":[70,45,48,60,65,35],"m":[[1,"pound"],[1,"splash"],[1,"copycat"],[4,"defense-curl"],[5,"stored-power"],[8,"encore"],[8,"minimize"],[10,"sing"],[12,"after-you"],[15,"sweet-kiss"],[16,"life-dew"],[16,"amnesia"],[19,"double-slap"],[19,"bestow"],[20,"metronome"],[20,"charm"],[23,"disarming-voice"],[24,"moonlight"],[28,"gravity"],[28,"draining-kiss"],[33,"magical-leaf"],[36,"follow-me"],[37,"wake-up-slap"],[37,"lucky-chant"],[40,"cosmic-power"],[41,"body-slam"],[46,"light-screen"],[46,"dazzling-gleam"],[48,"healing-wish"],[51,"meteor-mash"],[55,"moonblast"]],"l":0},"36":{"t":["fairy"],"b":[95,70,73,95,90,60],"m":[[1,"pound"],[1,"splash"],[1,"copycat"],[4,"defense-curl"],[5,"stored-power"],[8,"encore"],[8,"minimize"],[9,"sing"],[12,"after-you"],[14,"sweet-kiss"],[16,"life-dew"],[16,"amnesia"],[19,"double-slap"],[19,"bestow"],[20,"metronome"],[20,"charm"],[23,"disarming-voice"],[24,"moonlight"],[27,"draining-kiss"],[28,"gravity"],[32,"magical-leaf"],[36,"follow-me"],[37,"wake-up-slap"],[37,"lucky-chant"],[40,"cosmic-power"],[41,"body-slam"],[46,"light-screen"],[46,"dazzling-gleam"],[48,"healing-wish"],[51,"meteor-mash"],[55,"moonblast"]],"l":0},"37":{"t":["fire"],"b":[38,41,40,50,65,65],"m":[[1,"tail-whip"],[1,"tackle"],[4,"disable"],[6,"ember"],[9,"baby-doll-eyes"],[12,"spite"],[15,"flame-charge"],[19,"incinerate"],[24,"payback"],[28,"roar"],[29,"confuse-ray"],[33,"feint-attack"],[36,"imprison"],[38,"will-o-wisp"],[43,"hex"],[44,"safeguard"],[47,"flame-burst"],[47,"captivate"],[51,"extrasensory"],[52,"grudge"],[56,"mystical-fire"],[61,"flamethrower"],[65,"heat-wave"],[69,"inferno"],[74,"fire-blast"],[85,"overheat"]],"l":0},"38":{"t":["fire"],"b":[73,76,75,81,100,100],"m":[[1,"tail-whip"],[1,"tackle"],[4,"disable"],[6,"ember"],[9,"baby-doll-eyes"],[12,"spite"],[15,"flame-charge"],[19,"incinerate"],[24,"payback"],[28,"roar"],[29,"confuse-ray"],[33,"feint-attack"],[36,"imprison"],[37,"will-o-wisp"],[42,"hex"],[44,"safeguard"],[47,"flame-burst"],[47,"captivate"],[51,"extrasensory"],[52,"grudge"],[55,"mystical-fire"],[60,"flamethrower"],[65,"heat-wave"],[69,"inferno"],[73,"fire-blast"],[85,"overheat"]],"l":0},"39":{"t":["normal","fairy"],"b":[115,45,20,45,25,20],"m":[[1,"pound"],[1,"copycat"],[4,"defense-curl"],[6,"sing"],[9,"play-nice"],[10,"bide"],[11,"covet"],[12,"stockpile"],[12,"spit-up"],[12,"swallow"],[15,"sweet-kiss"],[16,"disable"],[19,"disarming-voice"],[20,"rest"],[20,"charm"],[24,"draining-kiss"],[28,"mimic"],[29,"rollout"],[33,"body-slam"],[37,"wake-up-slap"],[42,"dazzling-gleam"],[47,"gyro-ball"],[51,"hyper-voice"],[55,"play-rough"],[60,"double-edge"],[80,"skull-bash"]],"l":0},"40":{"t":["normal","fairy"],"b":[140,70,45,85,50,45],"m":[[1,"pound"],[1,"copycat"],[4,"defense-curl"],[5,"sing"],[9,"play-nice"],[10,"echoed-voice"],[10,"bide"],[12,"stockpile"],[12,"spit-up"],[12,"swallow"],[15,"play-rough"],[16,"disable"],[19,"covet"],[20,"rest"],[20,"charm"],[23,"sweet-kiss"],[28,"mimic"],[28,"swift"],[33,"rollout"],[37,"body-slam"],[41,"wake-up-slap"],[46,"dazzling-gleam"],[51,"tera-blast"],[55,"gyro-ball"],[59,"hyper-voice"],[64,"double-edge"],[76,"skull-bash"]],"l":0},"41":{"t":["poison","flying"],"b":[40,45,35,30,40,55],"m":[[1,"absorb"],[5,"supersonic"],[9,"wing-attack"],[10,"mean-look"],[14,"astonish"],[19,"swift"],[20,"quick-guard"],[23,"poison-fang"],[28,"toxic"],[33,"bite"],[35,"haze"],[45,"sludge-bomb"],[49,"fly"],[53,"confuse-ray"],[58,"leech-life"],[75,"brave-bird"]],"l":0},"42":{"t":["poison","flying"],"b":[75,80,70,65,75,90],"m":[[1,"absorb"],[6,"supersonic"],[10,"wing-attack"],[10,"mean-look"],[14,"astonish"],[19,"swift"],[20,"quick-guard"],[24,"poison-fang"],[28,"toxic"],[34,"bite"],[39,"crunch"],[41,"haze"],[45,"sludge-bomb"],[49,"fly"],[55,"confuse-ray"],[65,"leech-life"],[85,"brave-bird"]],"l":0},"43":{"t":["grass","poison"],"b":[45,50,55,75,65,30],"m":[[1,"absorb"],[1,"growth"],[6,"acid"],[8,"sweet-scent"],[12,"mega-drain"],[16,"poison-powder"],[20,"magical-leaf"],[23,"lucky-chant"],[25,"venoshock"],[30,"stun-spore"],[32,"grassy-terrain"],[34,"sleep-powder"],[36,"moonlight"],[39,"giga-drain"],[39,"natural-gift"],[44,"toxic"],[48,"moonblast"],[52,"sludge-bomb"],[65,"petal-dance"],[85,"leaf-storm"]],"l":0},"44":{"t":["grass","poison"],"b":[60,65,70,85,75,40],"m":[[1,"absorb"],[1,"growth"],[5,"acid"],[8,"sweet-scent"],[12,"mega-drain"],[17,"poison-powder"],[21,"magical-leaf"],[23,"lucky-chant"],[26,"venoshock"],[31,"stun-spore"],[35,"sleep-powder"],[38,"grassy-terrain"],[39,"giga-drain"],[39,"natural-gift"],[44,"toxic"],[44,"moonlight"],[49,"moonblast"],[53,"sludge-bomb"],[65,"petal-dance"],[85,"leaf-storm"]],"l":0},"45":{"t":["grass","poison"],"b":[75,80,85,110,90,50],"m":[[1,"absorb"],[1,"growth"],[5,"acid"],[8,"sweet-scent"],[12,"mega-drain"],[17,"poison-powder"],[21,"magical-leaf"],[23,"lucky-chant"],[25,"venoshock"],[30,"stun-spore"],[35,"petal-blizzard"],[38,"grassy-terrain"],[39,"sleep-powder"],[39,"natural-gift"],[43,"giga-drain"],[44,"moonlight"],[48,"toxic"],[53,"moonblast"],[57,"sludge-bomb"],[61,"sludge-wave"],[66,"petal-dance"],[85,"leaf-storm"]],"l":0},"46":{"t":["bug","grass"],"b":[35,70,55,45,55,25],"m":[[1,"scratch"],[5,"sleep-powder"],[9,"poison-powder"],[14,"stun-spore"],[19,"absorb"],[23,"mega-drain"],[27,"struggle-bug"],[32,"grass-knot"],[33,"growth"],[37,"fury-swipes"],[41,"fury-cutter"],[43,"aromatherapy"],[45,"spore"],[49,"rage-powder"],[50,"leech-life"],[55,"slash"],[59,"bullet-seed"]],"l":0},"47":{"t":["bug","grass"],"b":[60,95,80,60,80,30],"m":[[1,"scratch"],[6,"sleep-powder"],[10,"poison-powder"],[14,"stun-spore"],[19,"absorb"],[24,"mega-drain"],[28,"struggle-bug"],[32,"grass-knot"],[37,"growth"],[37,"fury-swipes"],[42,"fury-cutter"],[46,"spore"],[50,"leech-life"],[51,"aromatherapy"],[55,"slash"],[59,"rage-powder"],[60,"bullet-seed"]],"l":0},"48":{"t":["bug","poison"],"b":[60,55,50,40,55,45],"m":[[1,"disable"],[1,"foresight"],[1,"struggle-bug"],[6,"tackle"],[11,"supersonic"],[15,"confusion"],[19,"poison-powder"],[24,"acid-spray"],[29,"venoshock"],[33,"pounce"],[37,"bug-bite"],[42,"psybeam"],[47,"stun-spore"],[51,"mega-drain"],[55,"bug-buzz"],[60,"sleep-powder"],[64,"skitter-smack"],[68,"lunge"],[73,"zen-headbutt"],[78,"poison-fang"],[82,"sludge-bomb"]],"l":0},"49":{"t":["bug","poison"],"b":[70,65,60,90,75,90],"m":[[1,"tackle"],[1,"disable"],[1,"foresight"],[5,"struggle-bug"],[10,"supersonic"],[15,"confusion"],[19,"poison-powder"],[23,"acid-spray"],[28,"silver-wind"],[33,"venoshock"],[37,"psybeam"],[42,"stun-spore"],[47,"mega-drain"],[51,"bug-buzz"],[55,"sleep-powder"],[60,"air-slash"],[63,"quiver-dance"],[65,"sludge-bomb"],[69,"sludge-wave"],[73,"psychic"]],"l":0},"50":{"t":["ground"],"b":[10,55,25,35,45,95],"m":[[1,"scratch"],[1,"sand-attack"],[4,"growl"],[8,"astonish"],[12,"mud-slap"],[12,"agility"],[17,"magnitude"],[22,"fury-swipes"],[26,"bulldoze"],[28,"sandstorm"],[31,"sucker-punch"],[36,"slash"],[40,"stomping-tantrum"],[44,"dig"],[44,"fissure"],[52,"earthquake"]],"l":0},"51":{"t":["ground"],"b":[35,100,50,50,70,120],"m":[[1,"scratch"],[1,"sand-attack"],[4,"growl"],[8,"astonish"],[12,"tri-attack"],[12,"agility"],[17,"mud-slap"],[22,"sand-tomb"],[26,"magnitude"],[30,"sandstorm"],[30,"fury-swipes"],[35,"bulldoze"],[40,"sucker-punch"],[44,"slash"],[48,"stomping-tantrum"],[53,"dig"],[54,"fissure"],[58,"earthquake"]],"l":0},"52":{"t":["normal"],"b":[40,45,35,40,40,90],"m":[[1,"growl"],[1,"fake-out"],[4,"feint"],[9,"scratch"],[13,"pay-day"],[17,"cut"],[20,"taunt"],[22,"swift"],[27,"bite"],[31,"fury-swipes"],[32,"screech"],[35,"headbutt"],[40,"tera-blast"],[40,"nasty-plot"],[45,"play-rough"],[45,"swagger"],[46,"captivate"],[49,"body-slam"],[53,"take-down"],[58,"night-slash"],[69,"double-edge"],[85,"skull-bash"]],"l":0},"53":{"t":["normal"],"b":[65,70,60,65,65,115],"m":[[1,"growl"],[1,"fake-out"],[4,"feint"],[9,"scratch"],[14,"pay-day"],[18,"cut"],[20,"taunt"],[22,"swift"],[27,"bite"],[32,"power-gem"],[36,"screech"],[36,"headbutt"],[40,"tera-blast"],[45,"swagger"],[45,"body-slam"],[46,"captivate"],[48,"nasty-plot"],[50,"take-down"],[54,"night-slash"],[58,"play-rough"],[74,"double-edge"],[85,"skull-bash"]],"l":0},"54":{"t":["water"],"b":[50,52,48,65,50,55],"m":[[1,"scratch"],[1,"tail-whip"],[1,"water-sport"],[5,"water-gun"],[10,"confusion"],[15,"fury-swipes"],[15,"disable"],[19,"water-pulse"],[21,"screech"],[23,"bubble-beam"],[27,"soak"],[28,"zen-headbutt"],[30,"psych-up"],[33,"aqua-tail"],[34,"amnesia"],[37,"psybeam"],[39,"wonder-room"],[41,"scald"],[46,"surf"],[56,"hydro-pump"]],"l":0},"55":{"t":["water"],"b":[80,82,78,95,80,85],"m":[[1,"scratch"],[1,"tail-whip"],[1,"water-sport"],[5,"water-gun"],[9,"confusion"],[14,"fury-swipes"],[15,"disable"],[19,"water-pulse"],[21,"screech"],[23,"bubble-beam"],[27,"zen-headbutt"],[27,"soak"],[30,"psych-up"],[32,"aqua-tail"],[36,"amnesia"],[37,"scald"],[41,"surf"],[45,"wonder-room"],[56,"hydro-pump"]],"l":0},"56":{"t":["fighting"],"b":[40,80,35,35,45,70],"m":[[1,"scratch"],[1,"leer"],[1,"focus-energy"],[6,"covet"],[8,"taunt"],[10,"mud-slap"],[14,"low-kick"],[17,"swagger"],[19,"pursuit"],[24,"seismic-toss"],[28,"low-sweep"],[29,"punishment"],[32,"retaliate"],[36,"screech"],[37,"assurance"],[41,"u-turn"],[45,"stomping-tantrum"],[48,"final-gambit"],[60,"cross-chop"],[80,"thrash"],[85,"close-combat"],[89,"outrage"],[94,"skull-bash"]],"l":0},"57":{"t":["fighting"],"b":[65,105,60,60,70,95],"m":[[1,"rage"],[1,"leer"],[1,"focus-energy"],[6,"scratch"],[8,"taunt"],[11,"covet"],[15,"mud-slap"],[17,"swagger"],[19,"low-kick"],[24,"pursuit"],[28,"seismic-toss"],[29,"punishment"],[32,"low-sweep"],[37,"retaliate"],[42,"assurance"],[44,"screech"],[46,"u-turn"],[50,"rage-fist"],[55,"stomping-tantrum"],[57,"final-gambit"],[65,"cross-chop"],[85,"thrash"],[89,"close-combat"],[94,"outrage"],[99,"skull-bash"]],"l":0},"58":{"t":["fire"],"b":[55,70,45,70,50,60],"m":[[1,"leer"],[1,"ember"],[4,"howl"],[8,"bite"],[10,"odor-sleuth"],[13,"flame-wheel"],[16,"helping-hand"],[20,"agility"],[24,"fire-fang"],[28,"heat-wave"],[33,"retaliate"],[38,"crunch"],[42,"take-down"],[44,"roar"],[48,"play-rough"],[53,"reversal"],[72,"outrage"],[85,"flare-blitz"],[89,"overheat"]],"l":0},"59":{"t":["fire"],"b":[90,110,80,100,80,95],"m":[[1,"leer"],[1,"ember"],[4,"howl"],[5,"flamethrower"],[10,"bite"],[10,"odor-sleuth"],[16,"helping-hand"],[20,"agility"],[24,"heat-wave"],[28,"retaliate"],[32,"extreme-speed"],[37,"crunch"],[42,"take-down"],[44,"roar"],[48,"play-rough"],[52,"reversal"],[72,"outrage"],[85,"overheat"],[89,"flare-blitz"]],"l":0},"60":{"t":["water"],"b":[40,50,40,40,40,90],"m":[[1,"water-gun"],[1,"water-sport"],[5,"hypnosis"],[9,"pound"],[14,"mud-shot"],[19,"chilling-water"],[23,"water-pulse"],[24,"rain-dance"],[27,"double-slap"],[32,"bubble-beam"],[37,"low-kick"],[38,"amnesia"],[41,"waterfall"],[45,"body-slam"],[48,"belly-drum"],[50,"wake-up-slap"],[55,"earth-power"],[59,"hydro-pump"],[76,"double-edge"]],"l":0},"61":{"t":["water"],"b":[65,65,65,50,50,90],"m":[[1,"water-gun"],[1,"water-sport"],[6,"hypnosis"],[10,"pound"],[14,"mud-shot"],[19,"chilling-water"],[24,"rain-dance"],[24,"water-pulse"],[28,"double-slap"],[32,"bubble-beam"],[37,"low-kick"],[38,"amnesia"],[42,"waterfall"],[46,"body-slam"],[50,"wake-up-slap"],[55,"earth-power"],[56,"belly-drum"],[59,"liquidation"],[65,"double-edge"]],"l":0},"62":{"t":["water","fighting"],"b":[90,95,95,70,90,70],"m":[[1,"water-gun"],[1,"water-sport"],[6,"hypnosis"],[11,"pound"],[15,"mud-shot"],[19,"chilling-water"],[24,"rain-dance"],[24,"water-pulse"],[29,"bubble-beam"],[33,"double-slap"],[37,"low-kick"],[38,"amnesia"],[42,"waterfall"],[43,"mind-reader"],[46,"body-slam"],[50,"wake-up-slap"],[55,"earth-power"],[56,"belly-drum"],[60,"liquidation"],[65,"dynamic-punch"],[85,"superpower"],[90,"double-edge"]],"l":0},"63":{"t":["psychic"],"b":[25,20,15,105,55,90],"m":[[1,"teleport"],[15,"psywave"],[30,"psyshock"],[45,"psychic"]],"l":0},"64":{"t":["psychic"],"b":[40,35,30,120,70,105],"m":[[1,"confusion"],[1,"teleport"],[5,"psybeam"],[6,"disable"],[10,"reflect"],[13,"flash"],[15,"ally-switch"],[15,"psywave"],[16,"kinesis"],[20,"night-shade"],[23,"miracle-eye"],[25,"recover"],[26,"substitute"],[30,"psyshock"],[33,"telekinesis"],[35,"psychic"],[40,"role-play"],[46,"trick"],[50,"calm-mind"],[55,"future-sight"]],"l":0},"65":{"t":["psychic"],"b":[55,50,45,135,95,120],"m":[[1,"confusion"],[1,"teleport"],[5,"psybeam"],[6,"disable"],[10,"reflect"],[13,"flash"],[15,"ally-switch"],[15,"psywave"],[16,"kinesis"],[20,"night-shade"],[23,"miracle-eye"],[25,"recover"],[26,"substitute"],[30,"psyshock"],[33,"telekinesis"],[35,"psychic"],[40,"role-play"],[46,"trick"],[50,"calm-mind"],[55,"future-sight"]],"l":0},"66":{"t":["fighting"],"b":[70,80,50,35,35,35],"m":[[1,"leer"],[1,"low-kick"],[4,"focus-energy"],[8,"revenge"],[8,"bide"],[9,"foresight"],[12,"low-sweep"],[16,"knock-off"],[20,"scary-face"],[21,"brick-break"],[26,"submission"],[30,"strength"],[34,"dual-chop"],[36,"bulk-up"],[40,"seismic-toss"],[60,"dynamic-punch"],[80,"superpower"],[85,"double-edge"]],"l":0},"67":{"t":["fighting"],"b":[80,100,70,50,60,45],"m":[[1,"leer"],[1,"low-kick"],[4,"focus-energy"],[8,"revenge"],[8,"bide"],[9,"foresight"],[13,"low-sweep"],[17,"knock-off"],[20,"scary-face"],[21,"brick-break"],[26,"submission"],[31,"strength"],[36,"dual-chop"],[42,"bulk-up"],[48,"seismic-toss"],[65,"dynamic-punch"],[85,"double-edge"],[89,"superpower"]],"l":0},"68":{"t":["fighting"],"b":[90,130,80,65,85,55],"m":[[1,"leer"],[1,"low-kick"],[4,"focus-energy"],[8,"revenge"],[8,"bide"],[9,"foresight"],[13,"low-sweep"],[18,"knock-off"],[20,"scary-face"],[22,"brick-break"],[26,"submission"],[31,"strength"],[36,"dual-chop"],[42,"bulk-up"],[48,"seismic-toss"],[65,"dynamic-punch"],[85,"double-edge"],[89,"superpower"]],"l":0},"69":{"t":["grass","poison"],"b":[50,75,35,70,30,40],"m":[[1,"vine-whip"],[7,"growth"],[11,"wrap"],[15,"sleep-powder"],[20,"acid-spray"],[25,"trailblaze"],[29,"grassy-glide"],[29,"sweet-scent"],[33,"magical-leaf"],[35,"gastro-acid"],[38,"venoshock"],[42,"poison-powder"],[46,"stun-spore"],[50,"wring-out"],[51,"knock-off"],[56,"giga-drain"],[60,"bullet-seed"],[64,"seed-bomb"],[69,"poison-jab"],[74,"sludge-bomb"],[78,"energy-ball"],[82,"sludge-wave"],[87,"slam"],[92,"power-whip"],[96,"leaf-storm"]],"l":0},"70":{"t":["grass","poison"],"b":[65,90,50,85,45,55],"m":[[1,"vine-whip"],[7,"growth"],[11,"wrap"],[15,"sleep-powder"],[19,"acid-spray"],[24,"trailblaze"],[28,"grassy-glide"],[32,"sweet-scent"],[32,"magical-leaf"],[37,"venoshock"],[39,"gastro-acid"],[42,"poison-powder"],[46,"stun-spore"],[50,"knock-off"],[50,"wring-out"],[55,"giga-drain"],[60,"bullet-seed"],[64,"seed-bomb"],[68,"sludge-bomb"],[73,"energy-ball"],[78,"sludge-wave"],[82,"slam"],[86,"power-whip"],[91,"leaf-storm"]],"l":0},"71":{"t":["grass","poison"],"b":[80,105,65,100,70,70],"m":[[1,"vine-whip"],[7,"growth"],[11,"wrap"],[15,"sleep-powder"],[19,"acid-spray"],[24,"trailblaze"],[29,"grassy-glide"],[32,"sweet-scent"],[33,"magical-leaf"],[37,"venoshock"],[39,"gastro-acid"],[42,"poison-powder"],[47,"stun-spore"],[50,"wring-out"],[51,"knock-off"],[55,"giga-drain"],[60,"bullet-seed"],[65,"poison-jab"],[69,"seed-bomb"],[73,"leaf-blade"],[78,"sludge-bomb"],[83,"sludge-wave"],[87,"slam"],[91,"power-whip"],[96,"leaf-storm"]],"l":0},"72":{"t":["water","poison"],"b":[40,40,35,50,100,70],"m":[[1,"poison-sting"],[6,"water-gun"],[11,"constrict"],[13,"toxic-spikes"],[15,"acid"],[19,"wrap"],[20,"screech"],[24,"supersonic"],[29,"chilling-water"],[31,"barrier"],[32,"acid-armor"],[33,"brine"],[37,"venoshock"],[42,"hex"],[47,"scald"],[49,"wring-out"],[51,"surf"],[55,"sludge-wave"],[64,"hydro-pump"],[84,"gunk-shot"]],"l":0},"73":{"t":["water","poison"],"b":[80,70,65,80,120,100],"m":[[1,"poison-sting"],[5,"water-gun"],[10,"constrict"],[13,"toxic-spikes"],[15,"acid"],[19,"wrap"],[20,"screech"],[23,"supersonic"],[28,"chilling-water"],[31,"barrier"],[33,"brine"],[34,"acid-armor"],[37,"venoshock"],[41,"hex"],[46,"scald"],[49,"wring-out"],[51,"poison-jab"],[55,"surf"],[59,"sludge-wave"],[65,"hydro-pump"],[85,"gunk-shot"]],"l":0},"74":{"t":["rock","ground"],"b":[40,80,100,30,30,20],"m":[[1,"tackle"],[1,"defense-curl"],[3,"sand-attack"],[4,"sandstorm"],[4,"mud-sport"],[6,"rock-polish"],[6,"bide"],[10,"rollout"],[12,"harden"],[14,"bulldoze"],[19,"magnitude"],[24,"rock-tomb"],[28,"take-down"],[28,"stealth-rock"],[32,"rock-slide"],[37,"stomping-tantrum"],[42,"rock-blast"],[46,"dig"],[50,"earthquake"],[65,"stone-edge"],[85,"self-destruct"],[85,"explosion"],[85,"double-edge"]],"l":0},"75":{"t":["rock","ground"],"b":[55,95,115,45,45,35],"m":[[1,"tackle"],[1,"defense-curl"],[3,"sand-attack"],[4,"sandstorm"],[4,"mud-sport"],[6,"rock-polish"],[6,"bide"],[10,"rollout"],[12,"harden"],[14,"bulldoze"],[18,"magnitude"],[23,"rock-tomb"],[28,"take-down"],[30,"stealth-rock"],[32,"rock-slide"],[36,"stomping-tantrum"],[41,"dig"],[45,"rock-blast"],[54,"earthquake"],[65,"stone-edge"],[85,"self-destruct"],[85,"explosion"],[85,"double-edge"]],"l":0},"76":{"t":["rock","ground"],"b":[80,120,130,55,65,45],"m":[[1,"tackle"],[1,"defense-curl"],[3,"sand-attack"],[4,"sandstorm"],[4,"mud-sport"],[6,"rock-polish"],[6,"bide"],[10,"rollout"],[12,"harden"],[15,"steamroller"],[19,"magnitude"],[23,"rock-tomb"],[28,"take-down"],[30,"stealth-rock"],[32,"bulldoze"],[36,"rock-slide"],[41,"stomping-tantrum"],[46,"dig"],[50,"rock-blast"],[54,"heavy-slam"],[65,"earthquake"],[70,"stone-edge"],[85,"self-destruct"],[85,"explosion"],[85,"double-edge"]],"l":0},"77":{"t":["fire"],"b":[50,85,55,65,65,90],"m":[[1,"tackle"],[1,"growl"],[5,"tail-whip"],[10,"ember"],[15,"flame-charge"],[19,"double-kick"],[20,"agility"],[25,"flame-wheel"],[30,"stomp"],[41,"take-down"],[45,"bounce"],[65,"inferno"],[70,"fire-blast"],[85,"flare-blitz"]],"l":0},"78":{"t":["fire"],"b":[65,100,70,80,80,105],"m":[[1,"tackle"],[1,"growl"],[5,"tail-whip"],[10,"ember"],[15,"flame-charge"],[20,"agility"],[20,"double-kick"],[24,"fury-attack"],[28,"flame-wheel"],[33,"stomp"],[40,"smart-strike"],[44,"take-down"],[48,"bounce"],[65,"inferno"],[70,"fire-blast"],[85,"flare-blitz"]],"l":0},"79":{"t":["water","psychic"],"b":[90,65,65,40,40,15],"m":[[1,"tackle"],[1,"curse"],[3,"growl"],[6,"water-gun"],[9,"yawn"],[12,"confusion"],[15,"disable"],[17,"chilling-water"],[22,"psybeam"],[26,"bubble-beam"],[27,"amnesia"],[30,"headbutt"],[30,"rest"],[33,"slack-off"],[35,"zen-headbutt"],[39,"psych-up"],[40,"surf"],[42,"rain-dance"],[44,"waterfall"],[45,"heal-pulse"],[48,"liquidation"]],"l":0},"80":{"t":["water","psychic"],"b":[95,75,110,100,80,30],"m":[[1,"tackle"],[1,"curse"],[3,"growl"],[6,"water-gun"],[9,"yawn"],[12,"confusion"],[15,"disable"],[16,"chilling-water"],[21,"psybeam"],[26,"bubble-beam"],[27,"amnesia"],[30,"headbutt"],[30,"rest"],[33,"slack-off"],[34,"psychic-noise"],[37,"withdraw"],[39,"psyshock"],[41,"psych-up"],[44,"surf"],[46,"rain-dance"],[48,"psychic"],[51,"heal-pulse"],[56,"hydro-pump"],[76,"future-sight"]],"l":0},"81":{"t":["electric","steel"],"b":[25,35,70,95,55,45],"m":[[1,"tackle"],[6,"thunder-shock"],[11,"supersonic"],[15,"thunder-wave"],[19,"magnet-bomb"],[24,"electro-ball"],[24,"screech"],[28,"magnet-rise"],[29,"sonic-boom"],[33,"gyro-ball"],[37,"mirror-shot"],[40,"metal-sound"],[42,"thunderbolt"],[44,"light-screen"],[47,"flash-cannon"],[48,"lock-on"],[51,"swift"],[58,"thunder"],[78,"zap-cannon"]],"l":0},"82":{"t":["electric","steel"],"b":[50,60,95,120,70,70],"m":[[1,"tackle"],[5,"thunder-shock"],[10,"supersonic"],[11,"electric-terrain"],[15,"thunder-wave"],[19,"magnet-bomb"],[23,"electro-ball"],[24,"screech"],[28,"magnet-rise"],[28,"sonic-boom"],[33,"gyro-ball"],[37,"mirror-shot"],[42,"thunderbolt"],[46,"metal-sound"],[47,"flash-cannon"],[51,"swift"],[52,"light-screen"],[55,"tri-attack"],[58,"lock-on"],[63,"thunder"],[83,"zap-cannon"]],"l":0},"83":{"t":["normal","flying"],"b":[52,90,55,58,62,60],"m":[[1,"sand-attack"],[1,"mirror-move"],[1,"feint"],[4,"focus-energy"],[5,"peck"],[5,"leer"],[9,"quick-attack"],[14,"poison-jab"],[18,"fury-cutter"],[22,"razor-leaf"],[27,"cut"],[32,"acrobatics"],[36,"pluck"],[40,"knock-off"],[45,"headbutt"],[45,"swords-dance"],[50,"night-slash"],[54,"body-slam"],[58,"take-down"],[60,"agility"],[63,"leaf-blade"],[75,"brave-bird"],[85,"double-edge"],[89,"skull-bash"],[94,"sky-attack"]],"l":0},"84":{"t":["normal","flying"],"b":[35,85,45,35,35,75],"m":[[1,"growl"],[1,"peck"],[5,"quick-attack"],[8,"leer"],[9,"fury-attack"],[14,"pluck"],[19,"pursuit"],[23,"double-hit"],[23,"agility"],[30,"acupressure"],[33,"swords-dance"],[36,"drill-peck"],[39,"endeavor"],[41,"lunge"],[46,"fly"],[65,"jump-kick"],[85,"thrash"],[90,"brave-bird"],[95,"skull-bash"],[99,"sky-attack"]],"l":0},"85":{"t":["normal","flying"],"b":[60,110,70,60,60,110],"m":[[1,"growl"],[1,"peck"],[6,"quick-attack"],[8,"leer"],[10,"tri-attack"],[14,"fury-attack"],[19,"pursuit"],[23,"agility"],[24,"pluck"],[28,"double-hit"],[30,"acupressure"],[34,"swords-dance"],[38,"drill-peck"],[43,"endeavor"],[43,"lunge"],[48,"fly"],[65,"jump-kick"],[85,"thrash"],[90,"brave-bird"],[95,"skull-bash"],[99,"sky-attack"]],"l":0},"86":{"t":["water"],"b":[65,45,55,45,70,45],"m":[[1,"headbutt"],[3,"growl"],[7,"charm"],[7,"water-sport"],[7,"water-gun"],[12,"icy-wind"],[13,"encore"],[16,"chilling-water"],[20,"water-pulse"],[21,"rest"],[23,"aqua-ring"],[25,"bubble-beam"],[30,"aurora-beam"],[34,"waterfall"],[38,"take-down"],[43,"aqua-tail"],[48,"ice-beam"],[51,"safeguard"],[53,"snowscape"],[53,"hail"],[65,"hydro-pump"],[85,"double-edge"]],"l":0},"87":{"t":["water","ice"],"b":[90,70,80,70,95,70],"m":[[1,"headbutt"],[3,"growl"],[7,"charm"],[7,"water-sport"],[7,"water-gun"],[12,"signal-beam"],[13,"encore"],[17,"icy-wind"],[21,"rest"],[21,"chilling-water"],[23,"aqua-ring"],[25,"avalanche"],[30,"water-pulse"],[34,"sheer-cold"],[35,"bubble-beam"],[39,"aurora-beam"],[43,"icicle-spear"],[48,"waterfall"],[53,"ice-spinner"],[53,"hail"],[57,"take-down"],[61,"safeguard"],[62,"aqua-tail"],[65,"snowscape"],[67,"ice-beam"],[71,"blizzard"],[75,"hydro-pump"],[85,"triple-axel"],[90,"double-edge"]],"l":0},"88":{"t":["poison"],"b":[80,80,50,40,50,25],"m":[[1,"pound"],[4,"harden"],[5,"poison-gas"],[9,"mud-slap"],[12,"disable"],[15,"sludge"],[20,"mud-shot"],[21,"minimize"],[24,"mud-bomb"],[28,"fling"],[33,"toxic"],[37,"screech"],[38,"sludge-bomb"],[42,"poison-jab"],[43,"acid-armor"],[48,"memento"],[50,"gunk-shot"],[85,"belch"]],"l":0},"89":{"t":["poison"],"b":[105,105,75,65,100,50],"m":[[1,"pound"],[4,"harden"],[6,"poison-gas"],[10,"mud-slap"],[12,"disable"],[15,"sludge"],[20,"mud-shot"],[21,"minimize"],[25,"mud-bomb"],[29,"fling"],[34,"toxic"],[37,"screech"],[38,"venom-drench"],[39,"sludge-bomb"],[43,"poison-jab"],[46,"acid-armor"],[50,"gunk-shot"],[57,"memento"],[85,"belch"]],"l":0},"90":{"t":["water"],"b":[30,65,100,45,25,40],"m":[[1,"water-gun"],[4,"withdraw"],[6,"tackle"],[11,"ice-shard"],[12,"leer"],[15,"icicle-spear"],[20,"chilling-water"],[25,"water-pulse"],[28,"protect"],[29,"bubble-beam"],[33,"supersonic"],[36,"iron-defense"],[38,"waterfall"],[44,"shell-smash"],[45,"liquidation"]],"l":0},"91":{"t":["water","ice"],"b":[50,95,180,85,45,70],"m":[[1,"water-gun"],[4,"withdraw"],[6,"tackle"],[11,"razor-shell"],[12,"leer"],[15,"spike-cannon"],[19,"ice-shard"],[24,"supersonic"],[28,"spikes"],[28,"protect"],[29,"aurora-beam"],[33,"icicle-spear"],[36,"iron-defense"],[37,"ice-spinner"],[42,"waterfall"],[44,"shell-smash"],[47,"ice-beam"],[51,"liquidation"],[55,"icicle-crash"],[65,"blizzard"],[70,"hydro-pump"]],"l":0},"92":{"t":["ghost","poison"],"b":[30,35,30,100,35,80],"m":[[1,"lick"],[5,"smog"],[8,"mean-look"],[10,"confuse-ray"],[15,"hypnosis"],[16,"spite"],[19,"poison-gas"],[20,"curse"],[23,"payback"],[28,"will-o-wisp"],[33,"acid-spray"],[37,"venoshock"],[41,"toxic"],[44,"destiny-bond"],[46,"hex"],[47,"nightmare"],[51,"night-shade"],[55,"sucker-punch"],[59,"dark-pulse"],[64,"shadow-ball"],[65,"dream-eater"],[69,"sludge-bomb"],[73,"sludge-wave"]],"l":0},"93":{"t":["ghost","poison"],"b":[45,50,45,115,55,95],"m":[[1,"lick"],[5,"smog"],[8,"mean-look"],[9,"confuse-ray"],[14,"hypnosis"],[16,"spite"],[19,"poison-gas"],[20,"curse"],[23,"payback"],[27,"shadow-punch"],[32,"will-o-wisp"],[37,"acid-spray"],[41,"venoshock"],[45,"toxic"],[47,"nightmare"],[50,"hex"],[54,"destiny-bond"],[55,"night-shade"],[59,"sucker-punch"],[64,"dark-pulse"],[65,"dream-eater"],[69,"sludge-bomb"],[73,"sludge-wave"],[77,"shadow-ball"]],"l":0},"94":{"t":["ghost","poison"],"b":[60,65,60,130,75,110],"m":[[1,"lick"],[6,"smog"],[8,"mean-look"],[10,"confuse-ray"],[14,"hypnosis"],[16,"spite"],[19,"poison-gas"],[20,"curse"],[24,"payback"],[28,"shadow-punch"],[32,"will-o-wisp"],[37,"acid-spray"],[42,"venoshock"],[46,"toxic"],[47,"nightmare"],[51,"hex"],[54,"destiny-bond"],[56,"night-shade"],[60,"sucker-punch"],[64,"dark-pulse"],[65,"dream-eater"],[69,"sludge-bomb"],[74,"sludge-wave"],[78,"shadow-ball"]],"l":0},"95":{"t":["rock","ground"],"b":[35,45,160,30,45,70],"m":[[1,"bind"],[1,"harden"],[1,"mud-sport"],[6,"tackle"],[8,"rock-polish"],[11,"rock-throw"],[15,"rock-tomb"],[16,"curse"],[19,"dragon-breath"],[24,"mud-slap"],[24,"screech"],[29,"bulldoze"],[32,"stealth-rock"],[33,"gyro-ball"],[38,"rock-slide"],[40,"sandstorm"],[43,"stomping-tantrum"],[47,"rock-blast"],[51,"drill-run"],[56,"slam"],[61,"earthquake"],[65,"iron-tail"],[69,"stone-edge"],[85,"double-edge"]],"l":0},"96":{"t":["psychic"],"b":[60,48,45,43,90,42],"m":[[1,"pound"],[5,"hypnosis"],[5,"disable"],[10,"confusion"],[15,"headbutt"],[18,"meditate"],[19,"poison-gas"],[24,"psybeam"],[25,"psych-up"],[29,"mind-reader"],[29,"wake-up-slap"],[33,"zen-headbutt"],[33,"swagger"],[37,"psychic"],[41,"nasty-plot"],[57,"future-sight"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"97":{"t":["psychic"],"b":[85,73,70,73,115,67],"m":[[1,"pound"],[5,"hypnosis"],[5,"disable"],[10,"confusion"],[15,"headbutt"],[18,"meditate"],[19,"poison-gas"],[23,"psybeam"],[25,"psych-up"],[29,"mind-reader"],[29,"wake-up-slap"],[34,"zen-headbutt"],[37,"swagger"],[42,"psychic"],[47,"nasty-plot"],[62,"future-sight"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"98":{"t":["water"],"b":[30,105,90,25,25,50],"m":[[1,"leer"],[1,"water-gun"],[1,"mud-sport"],[4,"harden"],[5,"vice-grip"],[9,"metal-claw"],[14,"mud-shot"],[16,"protect"],[19,"water-pulse"],[23,"brine"],[27,"stomp"],[32,"flail"],[37,"dive"],[40,"swords-dance"],[41,"slam"],[48,"guillotine"],[56,"crabhammer"]],"l":0},"99":{"t":["water"],"b":[55,130,115,50,50,75],"m":[[1,"leer"],[1,"water-gun"],[1,"mud-sport"],[4,"harden"],[6,"vice-grip"],[10,"metal-claw"],[14,"mud-shot"],[16,"protect"],[19,"water-pulse"],[24,"brine"],[28,"stomp"],[32,"dive"],[37,"flail"],[42,"slam"],[48,"swords-dance"],[52,"hammer-arm"],[60,"guillotine"],[62,"crabhammer"]],"l":0},"100":{"t":["electric"],"b":[40,30,50,55,55,100],"m":[[1,"tackle"],[1,"charge"],[6,"thunder-shock"],[6,"eerie-impulse"],[11,"sonic-boom"],[13,"screech"],[15,"rollout"],[19,"electroweb"],[24,"shock-wave"],[29,"swift"],[29,"light-screen"],[33,"electro-ball"],[34,"magnet-rise"],[37,"volt-switch"],[42,"thunderbolt"],[47,"gyro-ball"],[50,"mirror-coat"],[65,"thunder"],[85,"self-destruct"],[85,"explosion"],[85,"zap-cannon"]],"l":0},"101":{"t":["electric"],"b":[60,50,70,80,80,150],"m":[[1,"tackle"],[1,"charge"],[5,"thunder-shock"],[6,"eerie-impulse"],[10,"sonic-boom"],[13,"screech"],[15,"spark"],[19,"rollout"],[23,"electroweb"],[28,"shock-wave"],[29,"light-screen"],[33,"swift"],[36,"magnet-rise"],[37,"electro-ball"],[42,"volt-switch"],[47,"thunderbolt"],[51,"gyro-ball"],[58,"mirror-coat"],[65,"thunder"],[85,"self-destruct"],[85,"explosion"],[85,"zap-cannon"]],"l":0},"102":{"t":["grass","psychic"],"b":[60,40,80,60,45,40],"m":[[1,"absorb"],[5,"barrage"],[5,"reflect"],[9,"hypnosis"],[10,"leech-seed"],[15,"stored-power"],[20,"mega-drain"],[24,"psywave"],[25,"synthesis"],[29,"grass-knot"],[34,"stun-spore"],[37,"natural-gift"],[38,"poison-powder"],[42,"confusion"],[47,"sleep-powder"],[50,"worry-seed"],[50,"bestow"],[52,"psybeam"],[56,"bullet-seed"],[60,"psychic-noise"],[65,"psyshock"],[70,"giga-drain"],[74,"uproar"],[78,"energy-ball"],[83,"psychic"],[88,"solar-beam"],[92,"leaf-storm"]],"l":0},"103":{"t":["grass","psychic"],"b":[95,95,85,125,75,55],"m":[[1,"absorb"],[5,"barrage"],[5,"reflect"],[9,"hypnosis"],[10,"leech-seed"],[15,"stored-power"],[19,"mega-drain"],[23,"psywave"],[25,"synthesis"],[27,"grass-knot"],[31,"psybeam"],[35,"stun-spore"],[37,"natural-gift"],[39,"poison-powder"],[43,"sleep-powder"],[47,"stomp"],[50,"worry-seed"],[50,"bestow"],[51,"bullet-seed"],[55,"giga-drain"],[59,"psychic-noise"],[63,"psyshock"],[67,"psychic"],[71,"energy-ball"],[75,"egg-bomb"],[79,"uproar"],[85,"wood-hammer"],[89,"future-sight"],[93,"solar-beam"],[97,"leaf-storm"]],"l":0},"104":{"t":["ground"],"b":[50,50,95,40,50,35],"m":[[1,"growl"],[1,"mud-slap"],[4,"tail-whip"],[6,"leer"],[8,"false-swipe"],[12,"bone-club"],[16,"headbutt"],[21,"fling"],[26,"stomping-tantrum"],[30,"bone-rush"],[32,"focus-energy"],[34,"dig"],[36,"endeavor"],[50,"bonemerang"],[70,"thrash"]],"l":0},"105":{"t":["ground"],"b":[60,80,110,50,80,45],"m":[[1,"growl"],[1,"mud-slap"],[4,"tail-whip"],[6,"leer"],[8,"false-swipe"],[13,"bone-club"],[17,"headbutt"],[21,"fling"],[26,"stomping-tantrum"],[28,"swords-dance"],[31,"dig"],[36,"focus-energy"],[42,"endeavor"],[50,"bonemerang"],[70,"thrash"]],"l":0},"106":{"t":["fighting"],"b":[50,120,53,35,110,87],"m":[[1,"tackle"],[1,"focus-energy"],[1,"fake-out"],[1,"helping-hand"],[1,"foresight"],[5,"double-kick"],[5,"meditate"],[10,"low-kick"],[12,"endure"],[15,"low-sweep"],[19,"sucker-punch"],[21,"wide-guard"],[24,"blaze-kick"],[28,"mind-reader"],[29,"facade"],[40,"reversal"],[44,"brick-break"],[60,"jump-kick"],[80,"mega-kick"],[85,"close-combat"],[89,"high-jump-kick"]],"l":0},"107":{"t":["fighting"],"b":[50,105,79,35,110,76],"m":[[1,"tackle"],[1,"focus-energy"],[1,"fake-out"],[1,"helping-hand"],[1,"foresight"],[5,"mach-punch"],[5,"leer"],[11,"pursuit"],[12,"detect"],[16,"comet-punch"],[21,"quick-guard"],[21,"low-kick"],[25,"low-sweep"],[28,"agility"],[29,"bullet-punch"],[34,"fire-punch"],[39,"ice-punch"],[40,"counter"],[43,"thunder-punch"],[48,"dizzy-punch"],[53,"drain-punch"],[57,"brick-break"],[61,"submission"],[66,"mega-punch"],[71,"close-combat"],[85,"focus-punch"]],"l":0},"108":{"t":["normal"],"b":[90,55,75,60,75,30],"m":[[1,"defense-curl"],[1,"lick"],[6,"rollout"],[10,"acid"],[14,"supersonic"],[19,"rage"],[24,"cut"],[24,"disable"],[28,"hidden-power"],[33,"stomp"],[38,"headbutt"],[41,"me-first"],[42,"mega-punch"],[42,"screech"],[45,"refresh"],[46,"knock-off"],[56,"thrash"],[57,"wring-out"],[60,"belly-drum"],[76,"power-whip"],[85,"skull-bash"]],"l":0},"109":{"t":["poison"],"b":[40,65,95,60,45,35],"m":[[1,"tackle"],[6,"poison-gas"],[8,"smokescreen"],[11,"smog"],[15,"clear-smog"],[20,"venoshock"],[24,"haze"],[25,"assurance"],[29,"gyro-ball"],[33,"sludge-bomb"],[38,"toxic"],[45,"sludge-wave"],[48,"memento"],[52,"destiny-bond"],[65,"gunk-shot"],[85,"self-destruct"],[85,"belch"],[85,"explosion"]],"l":0},"110":{"t":["poison"],"b":[65,90,120,85,70,60],"m":[[1,"tackle"],[6,"poison-gas"],[8,"smokescreen"],[11,"smog"],[15,"double-hit"],[19,"clear-smog"],[24,"haze"],[24,"venoshock"],[29,"assurance"],[33,"gyro-ball"],[37,"sludge-bomb"],[42,"toxic"],[47,"sludge-wave"],[55,"heat-wave"],[56,"memento"],[62,"destiny-bond"],[65,"gunk-shot"],[85,"self-destruct"],[85,"belch"],[85,"explosion"]],"l":0},"111":{"t":["ground","rock"],"b":[80,85,95,30,30,25],"m":[[1,"tackle"],[1,"tail-whip"],[1,"sand-attack"],[5,"smack-down"],[10,"fury-attack"],[15,"bulldoze"],[19,"rock-tomb"],[20,"scary-face"],[23,"horn-attack"],[28,"chip-away"],[33,"stomping-tantrum"],[37,"rock-blast"],[41,"dig"],[46,"take-down"],[50,"leer"],[60,"earthquake"],[60,"horn-drill"],[65,"stone-edge"],[85,"megahorn"]],"l":0},"112":{"t":["ground","rock"],"b":[105,130,120,45,45,40],"m":[[1,"tackle"],[1,"tail-whip"],[1,"sand-attack"],[5,"smack-down"],[9,"fury-attack"],[14,"bulldoze"],[19,"rock-tomb"],[20,"scary-face"],[23,"horn-attack"],[27,"chip-away"],[32,"stomping-tantrum"],[37,"rock-blast"],[41,"dig"],[45,"take-down"],[50,"leer"],[60,"hammer-arm"],[65,"earthquake"],[68,"horn-drill"],[69,"stone-edge"],[85,"megahorn"]],"l":0},"113":{"t":["normal"],"b":[250,5,5,35,105,50],"m":[[1,"pound"],[1,"defense-curl"],[1,"charm"],[1,"copycat"],[1,"minimize"],[4,"tail-whip"],[5,"growl"],[6,"covet"],[9,"refresh"],[10,"disarming-voice"],[12,"life-dew"],[14,"sweet-kiss"],[19,"echoed-voice"],[20,"bestow"],[24,"hidden-power"],[28,"sing"],[28,"heal-pulse"],[32,"fling"],[32,"helping-hand"],[36,"light-screen"],[37,"tera-blast"],[44,"soft-boiled"],[45,"uproar"],[52,"healing-wish"],[85,"last-resort"]],"l":0},"114":{"t":["grass"],"b":[65,55,115,100,40,60],"m":[[1,"bind"],[6,"absorb"],[8,"growth"],[11,"stun-spore"],[15,"confusion"],[19,"mega-drain"],[24,"grass-knot"],[29,"poison-powder"],[33,"ancient-power"],[33,"natural-gift"],[37,"knock-off"],[39,"leech-seed"],[42,"giga-drain"],[44,"tickle"],[46,"sleep-powder"],[46,"wring-out"],[49,"amnesia"],[50,"slam"],[52,"ingrain"],[55,"energy-ball"],[56,"grassy-terrain"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"115":{"t":["normal"],"b":[105,95,80,40,80,90],"m":[[1,"pound"],[1,"tail-whip"],[1,"leer"],[4,"growl"],[5,"comet-punch"],[8,"fake-out"],[12,"bite"],[17,"stomp"],[20,"focus-energy"],[24,"headbutt"],[28,"sucker-punch"],[33,"mega-punch"],[37,"crunch"],[40,"endure"],[44,"reversal"],[49,"body-slam"],[54,"take-down"],[65,"outrage"],[85,"last-resort"],[85,"mega-kick"],[90,"skull-bash"]],"l":0},"116":{"t":["water"],"b":[30,40,70,70,25,60],"m":[[1,"leer"],[1,"water-gun"],[5,"smokescreen"],[10,"twister"],[15,"focus-energy"],[15,"chilling-water"],[20,"brine"],[24,"dragon-breath"],[30,"agility"],[30,"scald"],[35,"laser-focus"],[40,"dragon-pulse"],[50,"dragon-dance"],[55,"rain-dance"],[60,"hydro-pump"]],"l":0},"117":{"t":["water"],"b":[55,65,95,95,45,85],"m":[[1,"leer"],[1,"water-gun"],[5,"smokescreen"],[10,"twister"],[15,"focus-energy"],[15,"chilling-water"],[20,"brine"],[25,"dragon-breath"],[30,"agility"],[30,"scald"],[35,"laser-focus"],[44,"dragon-pulse"],[58,"dragon-dance"],[64,"hydro-pump"],[65,"rain-dance"]],"l":0},"118":{"t":["water"],"b":[45,67,60,35,50,63],"m":[[1,"tail-whip"],[1,"peck"],[1,"water-sport"],[6,"supersonic"],[10,"water-pulse"],[14,"quick-attack"],[19,"bubble-beam"],[20,"agility"],[24,"horn-attack"],[25,"aqua-ring"],[30,"flail"],[34,"dive"],[40,"soak"],[50,"megahorn"],[50,"horn-drill"]],"l":0},"119":{"t":["water"],"b":[80,92,65,65,80,68],"m":[[1,"tail-whip"],[1,"peck"],[1,"water-sport"],[6,"supersonic"],[11,"quick-attack"],[15,"water-pulse"],[19,"bubble-beam"],[20,"agility"],[24,"horn-attack"],[25,"aqua-ring"],[30,"flail"],[34,"dive"],[44,"soak"],[50,"megahorn"],[58,"horn-drill"]],"l":0},"120":{"t":["water"],"b":[30,45,55,70,55,85],"m":[[1,"tackle"],[1,"harden"],[5,"water-gun"],[10,"psywave"],[15,"confuse-ray"],[16,"minimize"],[19,"rapid-spin"],[22,"camouflage"],[23,"water-pulse"],[28,"swift"],[32,"light-screen"],[33,"gyro-ball"],[35,"reflect-type"],[37,"psybeam"],[41,"bubble-beam"],[46,"scald"],[48,"recover"],[50,"power-gem"],[52,"cosmic-power"],[54,"psychic"],[59,"surf"],[64,"hydro-pump"]],"l":0},"121":{"t":["water","psychic"],"b":[60,75,85,100,85,115],"m":[[1,"tackle"],[1,"harden"],[5,"water-gun"],[9,"psywave"],[14,"confuse-ray"],[16,"minimize"],[19,"rapid-spin"],[22,"camouflage"],[23,"water-pulse"],[27,"bubble-beam"],[32,"swift"],[32,"light-screen"],[35,"reflect-type"],[36,"gyro-ball"],[40,"psybeam"],[45,"psyshock"],[48,"recover"],[50,"scald"],[52,"cosmic-power"],[54,"power-gem"],[58,"psychic"],[63,"surf"],[68,"hydro-pump"]],"l":0},"122":{"t":["psychic","fairy"],"b":[40,45,65,100,120,90],"m":[[1,"pound"],[1,"baton-pass"],[1,"encore"],[1,"copycat"],[1,"power-swap"],[1,"guard-swap"],[1,"wide-guard"],[1,"quick-guard"],[1,"barrier"],[1,"tickle"],[8,"meditate"],[11,"double-slap"],[15,"confusion"],[16,"role-play"],[20,"protect"],[22,"magical-leaf"],[24,"recycle"],[28,"psybeam"],[29,"substitute"],[32,"mimic"],[32,"psyshock"],[36,"light-screen"],[36,"reflect"],[36,"safeguard"],[36,"trick"],[40,"sucker-punch"],[45,"dazzling-gleam"],[50,"psychic"],[52,"teeter-dance"],[68,"future-sight"]],"l":0},"123":{"t":["bug","flying"],"b":[70,110,80,55,80,105],"m":[[1,"leer"],[1,"vacuum-wave"],[6,"quick-attack"],[10,"fury-cutter"],[14,"pursuit"],[16,"double-team"],[19,"wing-attack"],[24,"pounce"],[28,"bug-bite"],[28,"focus-energy"],[32,"double-hit"],[32,"agility"],[37,"u-turn"],[42,"lunge"],[44,"swords-dance"],[44,"laser-focus"],[46,"dual-wingbeat"],[50,"night-slash"]],"l":0},"124":{"t":["ice","psychic"],"b":[65,50,35,115,95,95],"m":[[1,"lick"],[6,"pound"],[8,"copycat"],[11,"powder-snow"],[15,"confusion"],[18,"screech"],[19,"icy-wind"],[24,"fake-tears"],[24,"frost-breath"],[29,"covet"],[31,"lucky-chant"],[33,"sing"],[37,"body-slam"],[42,"psyshock"],[46,"mean-look"],[47,"wake-up-slap"],[49,"wring-out"],[51,"psychic"],[52,"perish-song"],[55,"sweet-kiss"],[60,"lovely-kiss"],[65,"ice-beam"],[69,"blizzard"],[85,"thrash"],[90,"future-sight"]],"l":0},"125":{"t":["electric"],"b":[65,83,57,95,85,105],"m":[[1,"leer"],[1,"quick-attack"],[5,"thunder-shock"],[8,"charge"],[12,"swift"],[17,"charge-beam"],[21,"electroweb"],[24,"screech"],[25,"electro-ball"],[30,"shock-wave"],[35,"thunder-wave"],[39,"thunder-punch"],[43,"volt-switch"],[48,"discharge"],[52,"light-screen"],[53,"low-kick"],[57,"thunderbolt"],[64,"giga-impact"],[69,"thunder"],[85,"zap-cannon"]],"l":0},"126":{"t":["fire"],"b":[65,95,57,100,85,93],"m":[[1,"leer"],[1,"smog"],[5,"ember"],[8,"smokescreen"],[12,"clear-smog"],[17,"feint-attack"],[22,"flame-charge"],[24,"scary-face"],[26,"incinerate"],[30,"confuse-ray"],[35,"flame-burst"],[40,"fire-punch"],[44,"lava-plume"],[48,"low-kick"],[52,"sunny-day"],[53,"heat-wave"],[64,"hyper-beam"],[68,"fire-blast"],[85,"flare-blitz"],[90,"overheat"]],"l":0},"127":{"t":["bug"],"b":[65,125,100,55,70,85],"m":[[1,"vice-grip"],[1,"harden"],[4,"focus-energy"],[12,"seismic-toss"],[16,"fury-cutter"],[20,"bug-bite"],[25,"brick-break"],[30,"double-hit"],[34,"x-scissor"],[38,"strength"],[40,"swords-dance"],[44,"submission"],[48,"guillotine"],[64,"thrash"],[84,"superpower"]],"l":0},"128":{"t":["normal"],"b":[75,100,95,40,70,110],"m":[[1,"tackle"],[1,"tail-whip"],[5,"work-up"],[10,"payback"],[15,"assurance"],[20,"horn-attack"],[24,"leer"],[25,"scary-face"],[30,"headbutt"],[35,"zen-headbutt"],[38,"focus-energy"],[39,"strength"],[40,"rest"],[43,"raging-bull"],[45,"swagger"],[55,"giga-impact"],[75,"thrash"],[85,"outrage"]],"l":0},"129":{"t":["water"],"b":[20,10,55,15,20,80],"m":[[1,"splash"],[15,"tackle"],[25,"flail"],[45,"hydro-pump"]],"l":0},"130":{"t":["water","flying"],"b":[95,125,79,60,100,81],"m":[[1,"splash"],[4,"whirlpool"],[6,"leer"],[8,"ice-fang"],[13,"dragon-rage"],[16,"scary-face"],[18,"brine"],[22,"tackle"],[26,"bite"],[28,"rain-dance"],[31,"waterfall"],[36,"crunch"],[36,"dragon-dance"],[40,"flail"],[44,"dragon-tail"],[49,"aqua-tail"],[54,"bounce"],[58,"hyper-beam"],[72,"outrage"],[85,"thrash"]],"l":0},"131":{"t":["water","ice"],"b":[130,85,80,85,95,60],"m":[[1,"growl"],[1,"water-gun"],[5,"sing"],[10,"mist"],[15,"life-dew"],[15,"chilling-water"],[20,"icy-wind"],[25,"avalanche"],[29,"bubble-beam"],[33,"confuse-ray"],[38,"icicle-spear"],[43,"waterfall"],[43,"safeguard"],[47,"body-slam"],[50,"rain-dance"],[51,"ice-beam"],[56,"surf"],[60,"perish-song"],[61,"dragon-pulse"],[65,"hydro-pump"],[65,"sheer-cold"],[69,"blizzard"]],"l":0},"132":{"t":["normal"],"b":[48,48,48,48,48,48],"m":[[1,"transform"]],"l":0},"133":{"t":["normal"],"b":[55,55,50,45,65,55],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[6,"covet"],[11,"double-kick"],[15,"baby-doll-eyes"],[20,"refresh"],[25,"bite"],[30,"copycat"],[30,"headbutt"],[35,"baton-pass"],[36,"focus-energy"],[40,"take-down"],[45,"charm"],[45,"trump-card"],[60,"double-edge"],[80,"skull-bash"],[85,"last-resort"]],"l":0},"134":{"t":["water"],"b":[130,65,60,110,95,65],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"double-kick"],[15,"water-gun"],[15,"baby-doll-eyes"],[19,"chilling-water"],[20,"haze"],[20,"refresh"],[23,"bubble-beam"],[28,"swift"],[30,"copycat"],[32,"bite"],[35,"aqua-ring"],[35,"baton-pass"],[36,"aurora-beam"],[36,"focus-energy"],[41,"scald"],[42,"mist"],[45,"acid-armor"],[45,"charm"],[45,"trump-card"],[46,"muddy-water"],[60,"hydro-pump"],[80,"double-edge"],[85,"last-resort"],[85,"skull-bash"]],"l":0},"135":{"t":["electric"],"b":[65,65,60,110,95,130],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"thunder-shock"],[15,"baby-doll-eyes"],[15,"charge-beam"],[19,"electroweb"],[20,"refresh"],[23,"shock-wave"],[28,"swift"],[30,"copycat"],[33,"thunder-wave"],[35,"baton-pass"],[36,"focus-energy"],[37,"double-kick"],[41,"bite"],[45,"agility"],[45,"charm"],[45,"trump-card"],[46,"volt-switch"],[51,"pin-missile"],[55,"discharge"],[59,"thunderbolt"],[65,"thunder"],[85,"last-resort"],[85,"double-edge"],[89,"skull-bash"],[93,"zap-cannon"]],"l":0},"136":{"t":["fire"],"b":[65,130,60,95,110,65],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"ember"],[15,"baby-doll-eyes"],[15,"double-kick"],[20,"flame-charge"],[20,"refresh"],[24,"smog"],[28,"bite"],[30,"copycat"],[33,"fire-fang"],[35,"baton-pass"],[36,"focus-energy"],[38,"headbutt"],[42,"temper-flare"],[45,"scary-face"],[45,"charm"],[45,"trump-card"],[46,"take-down"],[47,"leer"],[60,"fire-blast"],[80,"flare-blitz"],[85,"last-resort"],[85,"double-edge"],[89,"skull-bash"]],"l":0},"137":{"t":["normal"],"b":[65,60,70,85,75,40],"m":[[1,"tackle"],[1,"conversion"],[4,"sharpen"],[5,"recycle"],[10,"magnet-rise"],[15,"thunder-shock"],[18,"barrier"],[19,"swift"],[23,"psybeam"],[25,"conversion-2"],[28,"thunder-wave"],[30,"agility"],[33,"signal-beam"],[35,"recover"],[37,"tera-blast"],[41,"discharge"],[46,"hyper-beam"],[50,"magic-coat"],[55,"lock-on"],[60,"double-edge"],[80,"zap-cannon"]],"l":0},"138":{"t":["rock","water"],"b":[35,40,100,90,55,35],"m":[[1,"bind"],[1,"withdraw"],[6,"rollout"],[10,"sand-attack"],[15,"smack-down"],[19,"rock-tomb"],[20,"leer"],[23,"water-gun"],[28,"water-pulse"],[33,"bubble-beam"],[37,"bite"],[41,"mud-shot"],[41,"protect"],[43,"tickle"],[46,"ancient-power"],[51,"scald"],[55,"horn-attack"],[55,"shell-smash"],[59,"muddy-water"],[65,"hydro-pump"]],"l":0},"139":{"t":["rock","water"],"b":[70,60,125,115,70,55],"m":[[1,"bind"],[1,"withdraw"],[5,"rollout"],[10,"sand-attack"],[15,"smack-down"],[20,"leer"],[20,"rock-tomb"],[24,"water-gun"],[28,"water-pulse"],[33,"bubble-beam"],[38,"spike-cannon"],[42,"bite"],[43,"protect"],[43,"tickle"],[46,"mud-shot"],[51,"crunch"],[56,"ancient-power"],[60,"scald"],[63,"shell-smash"],[65,"horn-attack"],[70,"muddy-water"],[74,"hydro-pump"]],"l":0},"140":{"t":["rock","water"],"b":[30,80,90,55,45,55],"m":[[1,"absorb"],[1,"harden"],[5,"scratch"],[10,"sand-attack"],[15,"rollout"],[20,"aqua-jet"],[20,"leer"],[25,"water-pulse"],[26,"endure"],[29,"bubble-beam"],[33,"smack-down"],[38,"rock-tomb"],[41,"protect"],[43,"mud-shot"],[47,"rock-blast"],[50,"wring-out"],[52,"waterfall"],[55,"metal-sound"],[57,"mega-drain"],[61,"slash"],[65,"leech-life"],[70,"liquidation"],[75,"stone-edge"]],"l":0},"141":{"t":["rock","water"],"b":[60,115,105,65,70,80],"m":[[1,"absorb"],[1,"harden"],[6,"scratch"],[10,"slash"],[10,"sand-attack"],[15,"rollout"],[20,"leer"],[20,"water-pulse"],[24,"bubble-beam"],[26,"endure"],[28,"aqua-jet"],[33,"smack-down"],[38,"rock-tomb"],[42,"mud-shot"],[43,"protect"],[46,"rock-blast"],[50,"wring-out"],[51,"waterfall"],[56,"mega-drain"],[60,"leech-life"],[63,"metal-sound"],[63,"swords-dance"],[64,"liquidation"],[70,"stone-edge"],[75,"night-slash"]],"l":0},"142":{"t":["rock","flying"],"b":[80,105,65,60,75,130],"m":[[1,"ancient-power"],[6,"bite"],[10,"thunder-fang"],[14,"ice-fang"],[15,"scary-face"],[19,"fire-fang"],[24,"supersonic"],[25,"roar"],[28,"wing-attack"],[32,"smack-down"],[37,"rock-tomb"],[42,"rock-slide"],[46,"rock-blast"],[50,"crunch"],[50,"agility"],[55,"iron-head"],[60,"take-down"],[64,"fly"],[68,"hyper-beam"],[73,"giga-impact"],[78,"stone-edge"],[85,"sky-attack"]],"l":0},"143":{"t":["normal"],"b":[160,110,65,65,110,30],"m":[[1,"screech"],[1,"defense-curl"],[1,"metronome"],[1,"lick"],[1,"stockpile"],[1,"swallow"],[1,"recycle"],[1,"block"],[1,"odor-sleuth"],[6,"tackle"],[11,"flail"],[12,"yawn"],[15,"fling"],[19,"covet"],[20,"rest"],[20,"snore"],[20,"sleep-talk"],[24,"bite"],[29,"chip-away"],[33,"crunch"],[36,"amnesia"],[37,"body-slam"],[41,"harden"],[42,"heavy-slam"],[47,"rollout"],[48,"belly-drum"],[49,"natural-gift"],[50,"snatch"],[51,"high-horsepower"],[55,"take-down"],[60,"giga-impact"],[65,"hammer-arm"],[85,"last-resort"],[85,"double-edge"],[85,"belch"],[89,"superpower"]],"l":0},"144":{"t":["ice","flying"],"b":[90,85,100,95,125,85],"m":[[1,"gust"],[1,"mist"],[5,"powder-snow"],[10,"reflect"],[15,"icy-wind"],[16,"leer"],[20,"air-cutter"],[20,"agility"],[24,"frost-breath"],[24,"mirror-coat"],[28,"ancient-power"],[30,"tailwind"],[33,"icicle-spear"],[38,"ice-spinner"],[40,"roost"],[42,"air-slash"],[46,"fly"],[50,"snowscape"],[50,"hail"],[51,"ice-beam"],[60,"haze"],[60,"mind-reader"],[65,"hurricane"],[69,"blizzard"],[70,"sheer-cold"],[85,"sky-attack"]],"l":1},"145":{"t":["electric","flying"],"b":[90,90,85,125,90,100],"m":[[1,"peck"],[5,"thunder-wave"],[9,"thunder-shock"],[10,"light-screen"],[15,"pluck"],[16,"leer"],[20,"charge-beam"],[20,"agility"],[24,"air-cutter"],[28,"shock-wave"],[30,"charge"],[33,"ancient-power"],[38,"volt-switch"],[40,"roost"],[42,"thunderbolt"],[46,"fly"],[50,"rain-dance"],[60,"detect"],[65,"thunder"],[65,"magnetic-flux"],[70,"hurricane"],[85,"zap-cannon"]],"l":1},"146":{"t":["fire","flying"],"b":[90,100,90,125,85,90],"m":[[1,"gust"],[1,"leer"],[6,"ember"],[10,"safeguard"],[15,"wing-attack"],[19,"air-cutter"],[20,"agility"],[25,"ancient-power"],[30,"incinerate"],[34,"dual-wingbeat"],[38,"burning-jealousy"],[40,"roost"],[43,"mystical-fire"],[48,"flamethrower"],[50,"sunny-day"],[52,"air-slash"],[57,"heat-wave"],[60,"endure"],[65,"hurricane"],[85,"sky-attack"],[89,"solar-beam"],[94,"overheat"]],"l":1},"147":{"t":["dragon"],"b":[41,64,45,50,50,50],"m":[[1,"wrap"],[1,"leer"],[6,"twister"],[11,"thunder-wave"],[15,"dragon-rage"],[19,"dragon-tail"],[20,"agility"],[25,"slam"],[30,"scale-shot"],[34,"aqua-tail"],[40,"safeguard"],[45,"rain-dance"],[50,"dragon-dance"],[51,"hyper-beam"],[65,"dragon-rush"],[85,"outrage"]],"l":0},"148":{"t":["dragon"],"b":[61,84,65,70,70,70],"m":[[1,"wrap"],[1,"leer"],[5,"twister"],[10,"thunder-wave"],[15,"dragon-rage"],[19,"dragon-tail"],[20,"agility"],[25,"slam"],[30,"scale-shot"],[34,"aqua-tail"],[46,"safeguard"],[53,"dragon-rush"],[53,"rain-dance"],[60,"dragon-dance"],[73,"hyper-beam"],[85,"outrage"]],"l":0},"149":{"t":["dragon","flying"],"b":[91,134,95,100,100,80],"m":[[1,"wrap"],[1,"leer"],[5,"twister"],[10,"thunder-wave"],[15,"dragon-rage"],[19,"dragon-tail"],[20,"agility"],[25,"slam"],[30,"scale-shot"],[35,"dragon-claw"],[39,"aqua-tail"],[45,"hurricane"],[46,"safeguard"],[53,"rain-dance"],[62,"dragon-dance"],[65,"fly"],[70,"dragon-rush"],[80,"hyper-beam"],[85,"outrage"],[88,"roost"]],"l":0},"150":{"t":["psychic"],"b":[106,110,90,154,90,130],"m":[[1,"disable"],[1,"confusion"],[1,"life-dew"],[1,"teleport"],[1,"laser-focus"],[5,"swift"],[9,"confuse-ray"],[14,"ancient-power"],[22,"psych-up"],[22,"psybeam"],[24,"safeguard"],[29,"miracle-eye"],[30,"psychic-noise"],[32,"amnesia"],[34,"psyshock"],[40,"aura-sphere"],[48,"psychic"],[56,"power-swap"],[56,"guard-swap"],[64,"mist"],[68,"psystrike"],[77,"barrier"],[80,"recover"],[88,"future-sight"],[88,"agility"],[93,"me-first"],[99,"calm-mind"]],"l":1},"151":{"t":["psychic"],"b":[100,100,100,100,100,100],"m":[[1,"pound"],[1,"reflect-type"],[1,"mimic"],[6,"confusion"],[10,"amnesia"],[11,"swift"],[15,"psybeam"],[20,"baton-pass"],[30,"ancient-power"],[35,"psycho-cut"],[39,"psychic-noise"],[40,"life-dew"],[43,"zen-headbutt"],[44,"barrier"],[48,"psychic-fangs"],[50,"nasty-plot"],[55,"mega-punch"],[60,"metronome"],[70,"imprison"],[70,"me-first"],[75,"future-sight"],[80,"transform"],[90,"aura-sphere"]],"l":1},"152":{"t":["grass"],"b":[45,49,65,49,65,45],"m":[[1,"tackle"],[1,"growl"],[6,"razor-leaf"],[11,"poison-powder"],[12,"synthesis"],[15,"grass-knot"],[17,"reflect"],[20,"magical-leaf"],[23,"leech-seed"],[23,"nature-power"],[23,"natural-gift"],[28,"sweet-scent"],[30,"bullet-seed"],[31,"light-screen"],[35,"seed-bomb"],[39,"body-slam"],[39,"safeguard"],[42,"aromatherapy"],[54,"solar-beam"],[74,"solar-blade"],[85,"leaf-storm"]],"l":0},"153":{"t":["grass"],"b":[60,62,80,63,80,60],"m":[[1,"tackle"],[1,"growl"],[6,"razor-leaf"],[11,"poison-powder"],[12,"synthesis"],[16,"grass-knot"],[18,"reflect"],[22,"magical-leaf"],[23,"nature-power"],[23,"natural-gift"],[26,"leech-seed"],[30,"bullet-seed"],[32,"sweet-scent"],[35,"seed-bomb"],[36,"light-screen"],[40,"grass-pledge"],[42,"aromatherapy"],[44,"body-slam"],[46,"safeguard"],[60,"solar-beam"],[80,"solar-blade"],[85,"leaf-storm"]],"l":0},"154":{"t":["grass"],"b":[80,82,100,83,100,80],"m":[[1,"tackle"],[1,"growl"],[6,"razor-leaf"],[10,"poison-powder"],[12,"synthesis"],[15,"grass-knot"],[18,"reflect"],[22,"magical-leaf"],[23,"nature-power"],[23,"natural-gift"],[26,"leech-seed"],[30,"bullet-seed"],[34,"sweet-scent"],[35,"seed-bomb"],[40,"light-screen"],[40,"grass-pledge"],[42,"aromatherapy"],[46,"body-slam"],[54,"safeguard"],[66,"petal-dance"],[85,"solar-beam"],[90,"solar-blade"],[94,"leaf-storm"]],"l":0},"155":{"t":["fire"],"b":[39,52,43,60,50,65],"m":[[1,"tackle"],[1,"leer"],[6,"smokescreen"],[10,"ember"],[15,"incinerate"],[22,"defense-curl"],[30,"burning-jealousy"],[35,"fire-pledge"],[39,"swift"],[43,"flamethrower"],[48,"heat-wave"],[53,"rollout"],[65,"inferno"],[85,"double-edge"],[90,"overheat"],[95,"eruption"]],"l":0},"156":{"t":["fire"],"b":[58,64,58,80,65,80],"m":[[1,"tackle"],[1,"leer"],[6,"smokescreen"],[10,"ember"],[15,"incinerate"],[24,"defense-curl"],[30,"burning-jealousy"],[35,"fire-pledge"],[40,"swift"],[45,"heat-wave"],[57,"rollout"],[65,"inferno"],[85,"double-edge"],[89,"overheat"],[93,"eruption"]],"l":0},"157":{"t":["fire"],"b":[78,84,78,109,85,100],"m":[[1,"tackle"],[1,"leer"],[6,"smokescreen"],[10,"ember"],[15,"incinerate"],[24,"defense-curl"],[30,"burning-jealousy"],[34,"fire-pledge"],[39,"swift"],[45,"heat-wave"],[61,"rollout"],[65,"inferno"],[85,"double-edge"],[90,"overheat"],[94,"eruption"]],"l":0},"158":{"t":["water"],"b":[50,65,64,44,48,43],"m":[[1,"scratch"],[1,"leer"],[6,"water-gun"],[11,"mud-slap"],[13,"scary-face"],[16,"bite"],[20,"chilling-water"],[24,"water-pulse"],[29,"flip-turn"],[33,"screech"],[34,"ice-fang"],[38,"flail"],[42,"crunch"],[47,"low-kick"],[52,"chip-away"],[56,"waterfall"],[61,"aqua-tail"],[66,"thrash"],[81,"superpower"]],"l":0},"159":{"t":["water"],"b":[65,80,80,59,63,58],"m":[[1,"scratch"],[1,"leer"],[6,"water-gun"],[10,"mud-slap"],[15,"bite"],[15,"scary-face"],[20,"chilling-water"],[24,"water-pulse"],[28,"flip-turn"],[33,"ice-fang"],[37,"screech"],[38,"flail"],[42,"low-kick"],[47,"chip-away"],[52,"crunch"],[56,"waterfall"],[60,"aqua-tail"],[67,"thrash"],[85,"superpower"]],"l":0},"160":{"t":["water"],"b":[85,105,100,79,83,78],"m":[[1,"scratch"],[1,"leer"],[6,"water-gun"],[10,"mud-slap"],[14,"bite"],[15,"scary-face"],[19,"chilling-water"],[24,"water-pulse"],[28,"flip-turn"],[30,"agility"],[33,"ice-fang"],[38,"flail"],[42,"low-kick"],[44,"screech"],[46,"chip-away"],[51,"waterfall"],[56,"crunch"],[60,"aqua-tail"],[72,"thrash"],[85,"superpower"]],"l":0},"161":{"t":["normal"],"b":[35,46,34,35,45,20],"m":[[1,"scratch"],[1,"growl"],[1,"foresight"],[4,"defense-curl"],[13,"fury-swipes"],[16,"helping-hand"],[18,"super-fang"],[19,"follow-me"],[25,"slam"],[28,"rest"],[31,"sucker-punch"],[36,"amnesia"],[39,"baton-pass"],[42,"me-first"],[42,"reversal"],[62,"double-edge"]],"l":0},"162":{"t":["normal"],"b":[85,76,64,45,55,90],"m":[[1,"scratch"],[1,"growl"],[1,"foresight"],[4,"defense-curl"],[13,"fury-swipes"],[15,"agility"],[17,"helping-hand"],[18,"super-fang"],[21,"follow-me"],[28,"slam"],[32,"rest"],[36,"sucker-punch"],[42,"amnesia"],[42,"me-first"],[42,"reversal"],[46,"baton-pass"],[62,"double-edge"]],"l":0},"163":{"t":["normal","flying"],"b":[60,30,30,36,56,50],"m":[[1,"growl"],[1,"peck"],[1,"foresight"],[5,"tackle"],[10,"echoed-voice"],[12,"reflect"],[15,"confusion"],[15,"defog"],[15,"psycho-shift"],[19,"acrobatics"],[23,"swift"],[28,"air-cutter"],[30,"roost"],[33,"zen-headbutt"],[37,"air-slash"],[41,"extrasensory"],[46,"take-down"],[51,"uproar"],[55,"moonblast"],[59,"hypnosis"],[64,"hurricane"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"164":{"t":["normal","flying"],"b":[100,50,50,86,96,70],"m":[[1,"growl"],[1,"peck"],[1,"foresight"],[5,"tackle"],[9,"echoed-voice"],[12,"reflect"],[14,"confusion"],[15,"defog"],[15,"psycho-shift"],[19,"acrobatics"],[23,"swift"],[27,"air-cutter"],[32,"air-slash"],[37,"extrasensory"],[38,"roost"],[41,"uproar"],[45,"moonblast"],[50,"hypnosis"],[63,"hurricane"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"165":{"t":["bug","flying"],"b":[40,20,30,40,80,55],"m":[[1,"tackle"],[6,"supersonic"],[10,"swift"],[12,"light-screen"],[12,"reflect"],[12,"safeguard"],[15,"mach-punch"],[19,"roost"],[20,"infestation"],[25,"acrobatics"],[26,"baton-pass"],[29,"aerial-ace"],[29,"agility"],[33,"silver-wind"],[38,"bug-buzz"],[43,"air-slash"]],"l":0},"166":{"t":["bug","flying"],"b":[55,35,50,55,110,85],"m":[[1,"tackle"],[6,"supersonic"],[11,"swift"],[12,"light-screen"],[12,"reflect"],[12,"safeguard"],[15,"infestation"],[19,"mach-punch"],[20,"roost"],[24,"acrobatics"],[29,"baton-pass"],[29,"aerial-ace"],[33,"silver-wind"],[33,"agility"],[38,"bug-buzz"],[43,"air-slash"],[62,"double-edge"]],"l":0},"167":{"t":["bug","poison"],"b":[40,60,40,40,40,30],"m":[[1,"string-shot"],[1,"constrict"],[5,"poison-sting"],[10,"absorb"],[12,"scary-face"],[15,"infestation"],[19,"acid-spray"],[24,"struggle-bug"],[29,"night-shade"],[29,"agility"],[29,"spider-web"],[33,"venoshock"],[37,"pounce"],[42,"bug-bite"],[45,"screech"],[47,"shadow-sneak"],[47,"sticky-web"],[51,"fury-swipes"],[51,"toxic-thread"],[55,"sucker-punch"],[60,"leech-life"],[65,"psychic"],[69,"poison-jab"]],"l":0},"168":{"t":["bug","poison"],"b":[70,90,70,60,70,40],"m":[[1,"string-shot"],[1,"constrict"],[5,"poison-sting"],[10,"absorb"],[12,"scary-face"],[15,"infestation"],[19,"acid-spray"],[22,"swords-dance"],[23,"struggle-bug"],[28,"night-shade"],[29,"spider-web"],[31,"agility"],[33,"venoshock"],[37,"pounce"],[41,"bug-bite"],[45,"screech"],[46,"shadow-sneak"],[51,"fury-swipes"],[54,"sticky-web"],[55,"sucker-punch"],[59,"toxic-thread"],[59,"leech-life"],[64,"psychic"],[69,"poison-jab"],[85,"megahorn"]],"l":0},"169":{"t":["poison","flying"],"b":[85,90,80,70,80,130],"m":[[1,"absorb"],[5,"supersonic"],[9,"wing-attack"],[10,"mean-look"],[14,"astonish"],[19,"swift"],[20,"quick-guard"],[23,"poison-fang"],[28,"toxic"],[34,"bite"],[39,"crunch"],[41,"haze"],[45,"sludge-bomb"],[49,"fly"],[54,"cross-poison"],[59,"confuse-ray"],[69,"leech-life"],[85,"brave-bird"]],"l":0},"170":{"t":["water","electric"],"b":[75,38,38,56,56,67],"m":[[1,"water-gun"],[6,"supersonic"],[10,"electro-ball"],[14,"thunder-wave"],[19,"bubble-beam"],[24,"confuse-ray"],[24,"charge"],[28,"spark"],[32,"signal-beam"],[32,"aqua-ring"],[37,"discharge"],[42,"scald"],[46,"flail"],[47,"ion-deluge"],[50,"take-down"],[55,"thunderbolt"],[65,"hydro-pump"],[69,"thunder"],[85,"zap-cannon"]],"l":0},"171":{"t":["water","electric"],"b":[125,58,58,76,76,67],"m":[[1,"water-gun"],[6,"supersonic"],[11,"electro-ball"],[15,"thunder-wave"],[19,"bubble-beam"],[24,"confuse-ray"],[24,"charge"],[27,"stockpile"],[27,"spit-up"],[27,"swallow"],[29,"spark"],[33,"signal-beam"],[36,"aqua-ring"],[37,"discharge"],[42,"scald"],[47,"flail"],[47,"ion-deluge"],[51,"thunderbolt"],[55,"take-down"],[65,"hydro-pump"],[69,"thunder"],[85,"zap-cannon"]],"l":0},"172":{"t":["electric"],"b":[20,40,15,35,35,60],"m":[[1,"tail-whip"],[1,"thunder-shock"],[4,"play-nice"],[8,"sweet-kiss"],[15,"charge-beam"],[16,"nasty-plot"],[20,"electroweb"],[20,"charm"],[24,"shock-wave"],[28,"thunder-wave"],[33,"volt-switch"],[38,"thunder-punch"],[45,"thunderbolt"],[49,"wild-charge"],[65,"thunder"],[85,"zap-cannon"]],"l":0},"173":{"t":["fairy"],"b":[50,25,28,45,55,15],"m":[[1,"pound"],[1,"splash"],[1,"copycat"],[5,"sing"],[9,"sweet-kiss"],[14,"disarming-voice"],[16,"encore"],[19,"draining-kiss"],[20,"charm"],[23,"magical-leaf"],[30,"dazzling-gleam"]],"l":0},"174":{"t":["normal","fairy"],"b":[90,30,15,40,20,15],"m":[[1,"pound"],[1,"copycat"],[4,"defense-curl"],[6,"sing"],[10,"sweet-kiss"],[14,"disarming-voice"],[16,"disable"],[19,"echoed-voice"],[20,"charm"],[23,"draining-kiss"],[27,"swift"],[32,"dazzling-gleam"],[37,"tera-blast"],[45,"uproar"]],"l":0},"175":{"t":["fairy"],"b":[35,20,65,40,65,20],"m":[[1,"pound"],[1,"growl"],[6,"sweet-kiss"],[8,"life-dew"],[12,"charm"],[15,"draining-kiss"],[17,"encore"],[19,"ancient-power"],[20,"yawn"],[24,"metronome"],[25,"bestow"],[28,"after-you"],[30,"dazzling-gleam"],[36,"safeguard"],[40,"follow-me"],[44,"baton-pass"],[50,"double-edge"],[52,"wish"],[85,"last-resort"]],"l":0},"176":{"t":["fairy","flying"],"b":[55,40,85,80,105,40],"m":[[1,"pound"],[1,"growl"],[6,"sweet-kiss"],[8,"life-dew"],[11,"fairy-wind"],[12,"charm"],[15,"aerial-ace"],[17,"encore"],[19,"draining-kiss"],[20,"yawn"],[24,"ancient-power"],[24,"metronome"],[25,"bestow"],[28,"after-you"],[30,"dazzling-gleam"],[36,"safeguard"],[40,"follow-me"],[44,"baton-pass"],[45,"fly"],[52,"wish"],[65,"double-edge"],[85,"last-resort"]],"l":0},"177":{"t":["psychic","flying"],"b":[40,50,45,70,45,70],"m":[[1,"leer"],[1,"peck"],[5,"stored-power"],[10,"teleport"],[12,"lucky-chant"],[15,"aerial-ace"],[20,"confuse-ray"],[24,"night-shade"],[26,"psycho-shift"],[30,"power-swap"],[30,"zen-headbutt"],[35,"air-slash"],[35,"guard-swap"],[36,"miracle-eye"],[40,"psyshock"],[40,"wish"],[44,"psychic"],[50,"me-first"],[55,"future-sight"]],"l":0},"178":{"t":["psychic","flying"],"b":[65,75,70,95,70,95],"m":[[1,"leer"],[1,"peck"],[5,"stored-power"],[10,"teleport"],[12,"lucky-chant"],[15,"aerial-ace"],[20,"confuse-ray"],[25,"night-shade"],[27,"tailwind"],[28,"psycho-shift"],[29,"air-slash"],[33,"zen-headbutt"],[34,"power-swap"],[34,"guard-swap"],[36,"miracle-eye"],[38,"psyshock"],[43,"psychic"],[48,"wish"],[50,"me-first"],[61,"future-sight"]],"l":0},"179":{"t":["electric"],"b":[55,40,40,65,45,35],"m":[[1,"tackle"],[1,"growl"],[6,"thunder-wave"],[10,"thunder-shock"],[11,"cotton-spore"],[15,"charge"],[15,"charge-beam"],[20,"electroweb"],[25,"shock-wave"],[29,"take-down"],[33,"electro-ball"],[36,"cotton-guard"],[38,"confuse-ray"],[42,"power-gem"],[43,"light-screen"],[46,"volt-switch"],[51,"discharge"],[56,"signal-beam"],[60,"dazzling-gleam"],[64,"thunderbolt"],[69,"thunder"],[85,"zap-cannon"]],"l":0},"180":{"t":["electric"],"b":[70,55,55,80,60,45],"m":[[1,"tackle"],[1,"growl"],[6,"thunder-shock"],[11,"thunder-wave"],[11,"cotton-spore"],[15,"charge-beam"],[16,"charge"],[19,"electroweb"],[24,"shock-wave"],[28,"take-down"],[32,"electro-ball"],[37,"confuse-ray"],[42,"volt-switch"],[43,"cotton-guard"],[46,"power-gem"],[50,"discharge"],[52,"light-screen"],[55,"signal-beam"],[60,"thunderbolt"],[64,"dazzling-gleam"],[68,"thunder"],[85,"zap-cannon"]],"l":0},"181":{"t":["electric"],"b":[90,75,85,115,90,55],"m":[[1,"tackle"],[1,"growl"],[6,"thunder-shock"],[11,"cotton-spore"],[11,"thunder-wave"],[15,"thunder-punch"],[16,"charge"],[19,"charge-beam"],[24,"electroweb"],[29,"shock-wave"],[33,"take-down"],[37,"electro-ball"],[42,"confuse-ray"],[46,"cotton-guard"],[47,"volt-switch"],[51,"power-gem"],[55,"signal-beam"],[57,"light-screen"],[60,"discharge"],[65,"thunderbolt"],[69,"dazzling-gleam"],[73,"dragon-pulse"],[78,"thunder"],[85,"zap-cannon"],[92,"fire-punch"]],"l":0},"182":{"t":["grass"],"b":[75,80,95,90,100,50],"m":[[1,"absorb"],[1,"growth"],[5,"acid"],[8,"sweet-scent"],[12,"mega-drain"],[17,"poison-powder"],[21,"magical-leaf"],[23,"lucky-chant"],[25,"venoshock"],[30,"stun-spore"],[35,"sleep-powder"],[38,"grassy-terrain"],[39,"quiver-dance"],[39,"giga-drain"],[39,"natural-gift"],[43,"toxic"],[44,"moonlight"],[48,"moonblast"],[53,"sludge-bomb"],[57,"petal-blizzard"],[73,"petal-dance"],[85,"leaf-storm"]],"l":0},"183":{"t":["water","fairy"],"b":[70,20,50,20,50,40],"m":[[1,"tail-whip"],[1,"defense-curl"],[1,"rollout"],[1,"helping-hand"],[1,"splash"],[5,"tackle"],[5,"water-sport"],[9,"water-gun"],[9,"charm"],[14,"bubble-beam"],[19,"slam"],[23,"draining-kiss"],[24,"aqua-ring"],[27,"bounce"],[27,"rain-dance"],[32,"aqua-tail"],[37,"alluring-voice"],[41,"play-rough"],[45,"body-slam"],[50,"take-down"],[65,"hydro-pump"],[85,"double-edge"],[89,"superpower"]],"l":0},"184":{"t":["water","fairy"],"b":[100,90,80,60,80,50],"m":[[1,"tail-whip"],[1,"water-gun"],[1,"defense-curl"],[1,"helping-hand"],[1,"splash"],[5,"water-sport"],[6,"rollout"],[9,"charm"],[10,"tackle"],[14,"bubble-beam"],[19,"slam"],[24,"draining-kiss"],[28,"bounce"],[30,"aqua-ring"],[32,"aqua-tail"],[35,"rain-dance"],[37,"alluring-voice"],[42,"play-rough"],[46,"body-slam"],[50,"take-down"],[65,"double-edge"],[85,"superpower"]],"l":0},"185":{"t":["rock"],"b":[70,100,115,30,65,30],"m":[[1,"flail"],[1,"fake-tears"],[1,"copycat"],[6,"rock-throw"],[12,"block"],[16,"mimic"],[19,"feint-attack"],[23,"rock-tomb"],[24,"tearful-look"],[28,"sucker-punch"],[33,"rock-blast"],[38,"low-kick"],[40,"counter"],[56,"hammer-arm"],[65,"stone-edge"],[80,"slam"],[85,"wood-hammer"],[89,"double-edge"],[94,"head-smash"]],"l":0},"186":{"t":["water"],"b":[90,75,75,90,100,70],"m":[[1,"water-gun"],[1,"water-sport"],[5,"hypnosis"],[10,"pound"],[15,"mud-shot"],[19,"chilling-water"],[23,"water-pulse"],[24,"rain-dance"],[27,"swagger"],[28,"double-slap"],[32,"bubble-beam"],[35,"perish-song"],[36,"low-kick"],[38,"amnesia"],[41,"waterfall"],[46,"scald"],[50,"body-slam"],[54,"wake-up-slap"],[56,"belly-drum"],[59,"bounce"],[64,"earth-power"],[68,"hyper-voice"],[72,"hydro-pump"],[85,"double-edge"]],"l":0},"187":{"t":["grass","flying"],"b":[35,35,40,35,55,50],"m":[[1,"tackle"],[1,"splash"],[4,"tail-whip"],[6,"absorb"],[10,"fairy-wind"],[15,"poison-powder"],[15,"synthesis"],[19,"stun-spore"],[19,"leech-seed"],[23,"sleep-powder"],[27,"cotton-spore"],[28,"bullet-seed"],[31,"rage-powder"],[33,"aerial-ace"],[37,"u-turn"],[38,"memento"],[40,"worry-seed"],[41,"seed-bomb"],[46,"bounce"],[51,"energy-ball"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"188":{"t":["grass","flying"],"b":[55,45,50,45,65,80],"m":[[1,"splash"],[4,"tail-whip"],[6,"absorb"],[10,"tackle"],[14,"fairy-wind"],[15,"synthesis"],[19,"poison-powder"],[20,"leech-seed"],[24,"stun-spore"],[28,"sleep-powder"],[31,"cotton-spore"],[31,"rage-powder"],[32,"aerial-ace"],[37,"bullet-seed"],[40,"worry-seed"],[42,"seed-bomb"],[44,"memento"],[46,"u-turn"],[50,"bounce"],[55,"energy-ball"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"189":{"t":["grass","flying"],"b":[75,55,70,55,95,110],"m":[[1,"splash"],[4,"tail-whip"],[6,"absorb"],[11,"tackle"],[15,"fairy-wind"],[15,"synthesis"],[19,"poison-powder"],[20,"leech-seed"],[24,"stun-spore"],[29,"sleep-powder"],[31,"rage-powder"],[33,"aerial-ace"],[35,"cotton-spore"],[37,"bullet-seed"],[40,"worry-seed"],[42,"seed-bomb"],[47,"u-turn"],[51,"energy-ball"],[55,"bounce"],[55,"memento"],[69,"solar-beam"],[85,"leaf-storm"]],"l":0},"190":{"t":["normal"],"b":[55,70,55,40,55,85],"m":[[1,"scratch"],[1,"tail-whip"],[4,"sand-attack"],[8,"astonish"],[11,"baton-pass"],[15,"tickle"],[15,"cut"],[19,"fury-swipes"],[25,"screech"],[29,"agility"],[30,"headbutt"],[35,"strength"],[39,"nasty-plot"],[40,"fling"],[45,"take-down"],[65,"double-edge"],[85,"last-resort"]],"l":0},"191":{"t":["grass"],"b":[30,30,30,30,30,30],"m":[[1,"tackle"],[1,"growth"],[4,"ingrain"],[7,"absorb"],[7,"grass-whistle"],[12,"mega-drain"],[13,"leech-seed"],[17,"trailblaze"],[19,"worry-seed"],[21,"magical-leaf"],[25,"giga-drain"],[25,"endeavor"],[28,"synthesis"],[30,"bullet-seed"],[31,"natural-gift"],[36,"sunny-day"],[39,"seed-bomb"],[59,"solar-beam"],[79,"double-edge"],[85,"leaf-storm"]],"l":0},"192":{"t":["grass"],"b":[75,75,55,105,85,30],"m":[[1,"tackle"],[1,"growth"],[4,"ingrain"],[7,"absorb"],[7,"grass-whistle"],[11,"mega-drain"],[13,"leech-seed"],[16,"magical-leaf"],[19,"worry-seed"],[22,"giga-drain"],[25,"endeavor"],[28,"synthesis"],[31,"natural-gift"],[39,"sunny-day"],[42,"petal-dance"],[62,"double-edge"],[82,"leaf-storm"]],"l":0},"193":{"t":["bug","flying"],"b":[65,65,45,75,45,95],"m":[[1,"tackle"],[1,"foresight"],[6,"gust"],[11,"double-team"],[14,"sonic-boom"],[17,"detect"],[18,"air-cutter"],[23,"struggle-bug"],[27,"silver-wind"],[30,"string-shot"],[31,"supersonic"],[36,"uproar"],[41,"pursuit"],[45,"skitter-smack"],[46,"screech"],[49,"leech-life"],[54,"ancient-power"],[59,"hypnosis"],[63,"air-slash"],[67,"bug-buzz"]],"l":0},"194":{"t":["water","ground"],"b":[55,45,45,25,25,15],"m":[[1,"tail-whip"],[1,"water-gun"],[4,"rain-dance"],[5,"mud-sport"],[8,"mud-shot"],[12,"mist"],[12,"haze"],[15,"chilling-water"],[19,"water-pulse"],[21,"yawn"],[24,"bulldoze"],[29,"slam"],[32,"amnesia"],[33,"aqua-tail"],[37,"stomping-tantrum"],[42,"dig"],[47,"toxic"],[51,"earthquake"]],"l":0},"195":{"t":["water","ground"],"b":[95,85,85,65,65,35],"m":[[1,"tail-whip"],[1,"water-gun"],[4,"rain-dance"],[5,"mud-sport"],[8,"mud-shot"],[12,"mist"],[12,"haze"],[15,"chilling-water"],[19,"water-pulse"],[23,"yawn"],[23,"bulldoze"],[28,"slam"],[33,"aqua-tail"],[37,"stomping-tantrum"],[40,"amnesia"],[41,"dig"],[46,"toxic"],[51,"earthquake"]],"l":0},"196":{"t":["psychic"],"b":[65,65,60,130,95,110],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"double-kick"],[15,"baby-doll-eyes"],[20,"confusion"],[20,"refresh"],[24,"swift"],[28,"bite"],[30,"morning-sun"],[30,"copycat"],[33,"psybeam"],[35,"power-swap"],[35,"baton-pass"],[36,"focus-energy"],[38,"psychic-noise"],[42,"psyshock"],[45,"psych-up"],[45,"charm"],[45,"trump-card"],[46,"psychic"],[60,"future-sight"],[80,"skull-bash"],[85,"last-resort"]],"l":0},"197":{"t":["dark"],"b":[95,65,110,60,130,65],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"snarl"],[15,"baby-doll-eyes"],[15,"double-kick"],[20,"thief"],[20,"refresh"],[24,"confuse-ray"],[30,"moonlight"],[30,"copycat"],[30,"headbutt"],[35,"lash-out"],[35,"guard-swap"],[35,"baton-pass"],[36,"focus-energy"],[40,"crunch"],[44,"take-down"],[45,"screech"],[45,"charm"],[45,"trump-card"],[48,"foul-play"],[50,"mean-look"],[65,"double-edge"],[85,"last-resort"],[85,"skull-bash"]],"l":0},"198":{"t":["dark","flying"],"b":[60,85,42,85,42,91],"m":[[1,"astonish"],[6,"peck"],[10,"gust"],[11,"haze"],[14,"pursuit"],[19,"payback"],[24,"snarl"],[28,"wing-attack"],[31,"taunt"],[32,"thief"],[35,"mean-look"],[37,"night-shade"],[42,"air-slash"],[46,"lash-out"],[50,"tailwind"],[51,"dark-pulse"],[55,"torment"],[56,"dual-wingbeat"],[60,"foul-play"],[60,"quash"],[64,"fly"],[69,"hurricane"],[85,"brave-bird"]],"l":0},"199":{"t":["water","psychic"],"b":[95,75,80,100,110,30],"m":[[1,"tackle"],[1,"curse"],[3,"growl"],[6,"water-gun"],[9,"yawn"],[12,"confusion"],[15,"disable"],[16,"chilling-water"],[20,"psybeam"],[25,"bubble-beam"],[27,"amnesia"],[29,"headbutt"],[30,"rest"],[33,"psychic-noise"],[33,"slack-off"],[36,"nasty-plot"],[38,"psyshock"],[39,"psych-up"],[41,"swagger"],[42,"rain-dance"],[43,"surf"],[45,"heal-pulse"],[47,"psychic"],[49,"trump-card"],[56,"hydro-pump"],[76,"future-sight"]],"l":0},"200":{"t":["ghost"],"b":[60,60,60,85,85,85],"m":[[1,"growl"],[1,"confusion"],[5,"spite"],[10,"astonish"],[15,"confuse-ray"],[19,"night-shade"],[19,"mean-look"],[23,"hex"],[28,"psybeam"],[32,"pain-split"],[37,"payback"],[41,"shadow-ball"],[46,"perish-song"],[50,"power-gem"],[50,"grudge"]],"l":0},"201":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"202":{"t":["psychic"],"b":[190,33,58,33,58,33],"m":[[1,"amnesia"],[1,"splash"],[1,"charm"],[1,"encore"],[1,"confusion"],[15,"counter"],[15,"destiny-bond"],[15,"safeguard"],[15,"mirror-coat"],[21,"psychic"]],"l":0},"203":{"t":["normal","psychic"],"b":[70,80,65,90,65,85],"m":[[1,"growl"],[1,"astonish"],[1,"power-swap"],[1,"guard-swap"],[5,"odor-sleuth"],[6,"tackle"],[10,"confusion"],[14,"assurance"],[19,"stomp"],[23,"agility"],[24,"swift"],[28,"psybeam"],[32,"double-hit"],[37,"strength"],[41,"baton-pass"],[42,"psychic-noise"],[46,"psyshock"],[46,"nasty-plot"],[50,"tera-blast"],[55,"twin-beam"],[60,"crunch"],[64,"uproar"],[69,"psychic"],[74,"double-edge"],[85,"future-sight"]],"l":0},"204":{"t":["bug"],"b":[50,65,90,35,35,15],"m":[[1,"tackle"],[1,"protect"],[9,"bug-bite"],[14,"take-down"],[20,"rollout"],[20,"bide"],[20,"autotomize"],[23,"curse"],[23,"natural-gift"],[28,"spikes"],[30,"lunge"],[35,"payback"],[39,"iron-defense"],[42,"gyro-ball"],[62,"double-edge"],[85,"self-destruct"],[85,"explosion"]],"l":0},"205":{"t":["bug","steel"],"b":[75,90,140,60,60,40],"m":[[1,"tackle"],[1,"protect"],[9,"bug-bite"],[14,"take-down"],[20,"rollout"],[20,"reflect"],[20,"bide"],[20,"autotomize"],[23,"curse"],[23,"natural-gift"],[28,"spikes"],[30,"lunge"],[34,"heavy-slam"],[39,"payback"],[42,"iron-defense"],[46,"gyro-ball"],[56,"magnet-rise"],[66,"double-edge"],[85,"explosion"],[85,"zap-cannon"],[85,"self-destruct"]],"l":0},"206":{"t":["normal"],"b":[100,70,70,65,65,45],"m":[[1,"defense-curl"],[1,"flail"],[5,"mud-slap"],[6,"spite"],[9,"rollout"],[14,"pursuit"],[16,"screech"],[19,"glare"],[23,"hidden-power"],[28,"ancient-power"],[28,"yawn"],[33,"drill-run"],[36,"roost"],[37,"headbutt"],[41,"strength"],[44,"coil"],[46,"air-slash"],[48,"endure"],[52,"endeavor"],[63,"hyper-drill"],[67,"dragon-rush"],[85,"double-edge"]],"l":0},"207":{"t":["ground","flying"],"b":[65,75,105,35,65,85],"m":[[1,"poison-sting"],[4,"sand-attack"],[7,"harden"],[10,"knock-off"],[14,"quick-attack"],[19,"sand-tomb"],[24,"aerial-ace"],[28,"bulldoze"],[32,"fury-cutter"],[35,"screech"],[37,"poison-tail"],[42,"slash"],[46,"u-turn"],[50,"dig"],[50,"swords-dance"],[55,"dual-wingbeat"],[55,"guillotine"],[60,"x-scissor"],[64,"sky-uppercut"],[68,"crabhammer"],[73,"earthquake"]],"l":0},"208":{"t":["steel","ground"],"b":[75,85,200,55,65,30],"m":[[1,"bind"],[1,"harden"],[1,"mud-sport"],[6,"tackle"],[8,"autotomize"],[8,"rock-polish"],[10,"rock-throw"],[14,"rock-tomb"],[16,"curse"],[19,"dragon-breath"],[24,"screech"],[24,"mud-slap"],[28,"gyro-ball"],[32,"stealth-rock"],[32,"bulldoze"],[37,"rock-slide"],[40,"sandstorm"],[42,"stomping-tantrum"],[46,"rock-blast"],[50,"iron-head"],[55,"drill-run"],[60,"slam"],[60,"magnet-rise"],[64,"crunch"],[68,"earthquake"],[73,"iron-tail"],[78,"stone-edge"],[85,"double-edge"],[89,"thunder-fang"],[93,"ice-fang"],[97,"fire-fang"]],"l":0},"209":{"t":["fairy"],"b":[60,80,50,40,40,30],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"scary-face"],[1,"charm"],[6,"thunder-fang"],[11,"ice-fang"],[15,"fire-fang"],[19,"bite"],[24,"lick"],[25,"roar"],[29,"headbutt"],[31,"taunt"],[33,"dazzling-gleam"],[37,"play-rough"],[42,"take-down"],[49,"crunch"],[85,"last-resort"]],"l":0},"210":{"t":["fairy"],"b":[90,120,75,60,60,45],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"scary-face"],[1,"charm"],[5,"thunder-fang"],[10,"ice-fang"],[15,"fire-fang"],[19,"bite"],[23,"lick"],[27,"roar"],[28,"headbutt"],[31,"taunt"],[33,"dazzling-gleam"],[37,"take-down"],[43,"play-rough"],[59,"crunch"],[79,"outrage"],[85,"last-resort"]],"l":0},"211":{"t":["water","poison"],"b":[65,95,85,55,55,85],"m":[[1,"poison-sting"],[4,"harden"],[5,"tackle"],[9,"water-gun"],[14,"fell-stinger"],[16,"minimize"],[19,"acid-spray"],[20,"spikes"],[23,"poison-tail"],[27,"rollout"],[32,"brine"],[36,"toxic-spikes"],[37,"revenge"],[40,"stockpile"],[40,"spit-up"],[41,"poison-jab"],[46,"waterfall"],[51,"pin-missile"],[52,"acupressure"],[55,"toxic"],[56,"destiny-bond"],[59,"liquidation"],[64,"aqua-tail"],[69,"take-down"],[73,"gunk-shot"]],"l":0},"212":{"t":["bug","steel"],"b":[70,130,100,55,80,65],"m":[[1,"leer"],[1,"vacuum-wave"],[6,"quick-attack"],[10,"fury-cutter"],[14,"bullet-punch"],[16,"double-team"],[19,"pursuit"],[24,"metal-claw"],[28,"focus-energy"],[28,"wing-attack"],[32,"iron-defense"],[32,"agility"],[33,"pounce"],[38,"bug-bite"],[42,"double-hit"],[44,"swords-dance"],[44,"laser-focus"],[46,"steel-wing"],[51,"u-turn"],[56,"lunge"],[60,"dual-wingbeat"],[64,"iron-head"],[69,"night-slash"]],"l":0},"213":{"t":["bug","rock"],"b":[20,10,230,10,230,5],"m":[[1,"wrap"],[1,"withdraw"],[1,"bide"],[5,"encore"],[6,"rollout"],[11,"struggle-bug"],[15,"rock-throw"],[20,"rock-tomb"],[20,"safeguard"],[25,"rest"],[30,"bug-bite"],[34,"rock-blast"],[35,"guard-split"],[35,"power-split"],[45,"gastro-acid"],[50,"sticky-web"],[50,"stone-edge"],[55,"power-trick"],[65,"shell-smash"],[101,"toxic"]],"l":0},"214":{"t":["bug","fighting"],"b":[80,125,75,40,95,85],"m":[[1,"tackle"],[1,"leer"],[6,"arm-thrust"],[10,"endure"],[11,"night-slash"],[15,"bullet-seed"],[19,"fury-attack"],[24,"fury-cutter"],[25,"counter"],[29,"pounce"],[33,"aerial-ace"],[37,"low-kick"],[42,"bug-bite"],[47,"chip-away"],[50,"swords-dance"],[51,"skitter-smack"],[55,"brick-break"],[60,"lunge"],[65,"take-down"],[69,"throat-chop"],[73,"thrash"],[80,"megahorn"],[85,"close-combat"]],"l":0},"215":{"t":["dark","ice"],"b":[55,95,55,35,75,115],"m":[[1,"scratch"],[1,"leer"],[6,"taunt"],[10,"feint-attack"],[15,"avalanche"],[20,"knock-off"],[24,"metal-claw"],[30,"fury-swipes"],[35,"ice-punch"],[36,"hone-claws"],[40,"lash-out"],[40,"snatch"],[44,"icicle-spear"],[44,"punishment"],[48,"throat-chop"],[48,"agility"],[53,"beat-up"],[54,"screech"],[58,"foul-play"],[62,"slash"],[80,"triple-axel"]],"l":0},"216":{"t":["normal"],"b":[60,80,50,50,50,40],"m":[[1,"lick"],[1,"baby-doll-eyes"],[1,"leer"],[1,"fake-tears"],[5,"scratch"],[9,"fling"],[14,"covet"],[17,"sweet-scent"],[19,"payback"],[23,"feint-attack"],[25,"play-nice"],[27,"slash"],[32,"play-rough"],[33,"charm"],[37,"strength"],[37,"rest"],[37,"snore"],[50,"thrash"]],"l":0},"217":{"t":["normal"],"b":[90,130,75,75,75,55],"m":[[1,"lick"],[1,"baby-doll-eyes"],[1,"leer"],[1,"fake-tears"],[6,"scratch"],[10,"fling"],[14,"covet"],[17,"sweet-scent"],[19,"payback"],[24,"feint-attack"],[25,"play-nice"],[28,"slash"],[32,"play-rough"],[33,"charm"],[35,"scary-face"],[37,"strength"],[41,"rest"],[41,"snore"],[48,"high-horsepower"],[65,"hammer-arm"],[85,"thrash"]],"l":0},"218":{"t":["fire"],"b":[40,40,40,70,40,20],"m":[[1,"smog"],[1,"yawn"],[6,"ember"],[11,"rock-throw"],[13,"harden"],[20,"clear-smog"],[24,"ancient-power"],[29,"incinerate"],[34,"flame-burst"],[36,"amnesia"],[38,"lava-plume"],[43,"body-slam"],[43,"recover"],[48,"heat-wave"],[52,"earth-power"],[65,"fire-blast"],[85,"overheat"]],"l":0},"219":{"t":["fire","rock"],"b":[60,50,120,90,80,30],"m":[[1,"smog"],[1,"yawn"],[6,"ember"],[11,"rock-throw"],[13,"harden"],[16,"rock-tomb"],[20,"clear-smog"],[25,"ancient-power"],[30,"incinerate"],[34,"flame-burst"],[36,"amnesia"],[38,"shell-smash"],[38,"power-gem"],[43,"lava-plume"],[47,"recover"],[48,"body-slam"],[52,"heat-wave"],[56,"earth-power"],[65,"fire-blast"],[85,"overheat"]],"l":0},"220":{"t":["ice","ground"],"b":[50,50,40,30,30,50],"m":[[1,"mud-slap"],[1,"odor-sleuth"],[5,"tackle"],[5,"mud-sport"],[10,"powder-snow"],[15,"flail"],[19,"sand-tomb"],[20,"mist"],[23,"ice-shard"],[25,"endure"],[28,"avalanche"],[33,"bulldoze"],[35,"amnesia"],[37,"ice-fang"],[41,"stomping-tantrum"],[46,"icicle-spear"],[51,"dig"],[55,"take-down"],[60,"earthquake"]],"l":0},"221":{"t":["ice","ground"],"b":[100,100,80,60,60,50],"m":[[1,"mud-slap"],[1,"odor-sleuth"],[5,"tackle"],[5,"mud-sport"],[9,"powder-snow"],[14,"flail"],[19,"sand-tomb"],[20,"mist"],[23,"ice-shard"],[25,"endure"],[27,"avalanche"],[32,"bulldoze"],[37,"fury-attack"],[37,"amnesia"],[41,"ice-fang"],[45,"stomping-tantrum"],[50,"icicle-spear"],[55,"dig"],[59,"take-down"],[64,"earthquake"],[84,"thrash"]],"l":0},"222":{"t":["water","rock"],"b":[65,55,95,65,95,35],"m":[[1,"tackle"],[1,"harden"],[6,"bubble"],[10,"aqua-ring"],[13,"refresh"],[15,"endure"],[15,"rollout"],[19,"rock-tomb"],[23,"lucky-chant"],[24,"water-pulse"],[29,"brine"],[29,"iron-defense"],[33,"spike-cannon"],[35,"life-dew"],[37,"ancient-power"],[42,"flail"],[47,"rock-slide"],[50,"recover"],[51,"scald"],[55,"rock-blast"],[55,"mirror-coat"],[60,"power-gem"],[65,"earth-power"],[69,"surf"],[73,"stone-edge"],[78,"hydro-pump"]],"l":0},"223":{"t":["water"],"b":[35,65,35,65,35,65],"m":[[1,"water-gun"],[1,"helping-hand"],[6,"water-pulse"],[8,"focus-energy"],[12,"psybeam"],[16,"brine"],[20,"aurora-beam"],[24,"lock-on"],[28,"bullet-seed"],[33,"signal-beam"],[37,"waterfall"],[40,"soak"],[41,"ice-beam"],[46,"hyper-beam"],[64,"hydro-pump"]],"l":0},"224":{"t":["water"],"b":[75,105,75,105,75,45],"m":[[1,"water-gun"],[1,"helping-hand"],[5,"water-pulse"],[8,"focus-energy"],[10,"constrict"],[15,"psybeam"],[19,"brine"],[23,"aurora-beam"],[24,"lock-on"],[28,"octazooka"],[28,"wring-out"],[33,"signal-beam"],[37,"bullet-seed"],[42,"waterfall"],[47,"ice-beam"],[48,"soak"],[54,"hyper-beam"],[65,"hydro-pump"]],"l":0},"225":{"t":["ice","flying"],"b":[45,55,45,65,45,75],"m":[[1,"present"],[15,"acrobatics"],[19,"icy-wind"],[24,"air-cutter"],[29,"frost-breath"],[33,"drill-peck"],[38,"ice-punch"],[43,"icicle-spear"],[47,"ice-spinner"],[51,"air-slash"],[56,"fly"],[61,"ice-beam"],[65,"blizzard"],[85,"brave-bird"]],"l":0},"226":{"t":["water","flying"],"b":[85,40,70,80,140,70],"m":[[1,"tackle"],[1,"roost"],[6,"wing-attack"],[10,"bullet-seed"],[15,"water-gun"],[16,"wide-guard"],[20,"psybeam"],[20,"agility"],[24,"supersonic"],[28,"confuse-ray"],[33,"water-pulse"],[36,"aqua-ring"],[38,"brine"],[42,"headbutt"],[46,"scald"],[51,"air-slash"],[56,"take-down"],[60,"surf"],[65,"hydro-pump"],[70,"hurricane"]],"l":0},"227":{"t":["steel","flying"],"b":[65,80,140,40,70,70],"m":[[1,"leer"],[1,"peck"],[4,"sand-attack"],[8,"fury-attack"],[12,"metal-claw"],[16,"aerial-ace"],[16,"agility"],[24,"slash"],[29,"steel-wing"],[32,"autotomize"],[33,"iron-head"],[37,"dual-wingbeat"],[40,"metal-sound"],[42,"payback"],[44,"spikes"],[47,"fly"],[48,"iron-defense"],[53,"night-slash"],[73,"brave-bird"]],"l":0},"228":{"t":["dark","fire"],"b":[45,60,30,80,50,65],"m":[[1,"leer"],[1,"ember"],[4,"howl"],[8,"smog"],[13,"roar"],[15,"payback"],[19,"snarl"],[20,"taunt"],[20,"odor-sleuth"],[23,"incinerate"],[28,"beat-up"],[32,"torment"],[33,"lash-out"],[37,"burning-jealousy"],[37,"embargo"],[41,"dark-pulse"],[46,"flamethrower"],[51,"heat-wave"],[52,"nasty-plot"],[65,"inferno"],[69,"fire-blast"],[85,"overheat"]],"l":0},"229":{"t":["dark","fire"],"b":[75,90,50,110,80,95],"m":[[1,"leer"],[1,"ember"],[4,"howl"],[8,"smog"],[13,"roar"],[15,"flame-charge"],[20,"payback"],[20,"taunt"],[20,"odor-sleuth"],[24,"snarl"],[28,"incinerate"],[33,"beat-up"],[35,"torment"],[37,"embargo"],[38,"lash-out"],[42,"burning-jealousy"],[46,"dark-pulse"],[51,"heat-wave"],[52,"nasty-plot"],[56,"thunder-fang"],[65,"inferno"],[69,"fire-blast"],[85,"overheat"]],"l":0},"230":{"t":["water","dragon"],"b":[75,95,95,95,95,85],"m":[[1,"leer"],[1,"water-gun"],[5,"smokescreen"],[10,"twister"],[15,"focus-energy"],[15,"chilling-water"],[20,"breaking-swipe"],[25,"brine"],[30,"agility"],[30,"scale-shot"],[34,"scald"],[35,"laser-focus"],[44,"dragon-pulse"],[58,"dragon-dance"],[64,"hydro-pump"],[65,"rain-dance"],[84,"wave-crash"],[88,"outrage"],[93,"draco-meteor"]],"l":0},"231":{"t":["ground"],"b":[90,60,60,40,40,40],"m":[[1,"tackle"],[1,"growl"],[1,"defense-curl"],[1,"odor-sleuth"],[6,"flail"],[10,"rollout"],[15,"bulldoze"],[15,"natural-gift"],[19,"endure"],[24,"slam"],[29,"take-down"],[33,"stomping-tantrum"],[33,"charm"],[37,"dig"],[45,"high-horsepower"],[65,"earthquake"],[85,"last-resort"],[85,"double-edge"]],"l":0},"232":{"t":["ground"],"b":[90,120,120,60,60,50],"m":[[1,"tackle"],[1,"growl"],[1,"defense-curl"],[1,"odor-sleuth"],[6,"fury-attack"],[11,"flail"],[15,"rapid-spin"],[15,"natural-gift"],[19,"rollout"],[19,"endure"],[24,"assurance"],[28,"bulldoze"],[32,"knock-off"],[33,"charm"],[37,"slam"],[37,"scary-face"],[42,"take-down"],[46,"rock-tomb"],[50,"stomping-tantrum"],[55,"dig"],[60,"high-horsepower"],[64,"giga-impact"],[68,"earthquake"],[85,"last-resort"],[85,"double-edge"]],"l":0},"233":{"t":["normal"],"b":[85,80,90,105,95,60],"m":[[1,"tackle"],[1,"conversion"],[4,"sharpen"],[5,"recycle"],[10,"magnet-rise"],[15,"thunder-shock"],[18,"barrier"],[20,"swift"],[24,"psybeam"],[24,"defense-curl"],[25,"conversion-2"],[28,"thunder-wave"],[30,"agility"],[33,"signal-beam"],[35,"recover"],[38,"tera-blast"],[42,"discharge"],[50,"lock-on"],[50,"magic-coat"],[60,"hyper-beam"],[80,"double-edge"],[85,"zap-cannon"]],"l":0},"234":{"t":["normal"],"b":[73,95,62,85,65,85],"m":[[1,"tackle"],[1,"me-first"],[3,"leer"],[7,"astonish"],[12,"hypnosis"],[16,"sand-attack"],[17,"stomp"],[21,"take-down"],[25,"confuse-ray"],[27,"calm-mind"],[32,"role-play"],[37,"zen-headbutt"],[43,"lunge"],[49,"imprison"],[50,"captivate"],[50,"entrainment"],[63,"jump-kick"],[83,"double-edge"]],"l":0},"235":{"t":["normal"],"b":[55,20,35,20,45,75],"m":[[1,"sketch"],[1,"tackle"],[21,"body-slam"]],"l":0},"236":{"t":["fighting"],"b":[35,35,35,35,35,35],"m":[[1,"tackle"],[1,"focus-energy"],[1,"fake-out"],[1,"helping-hand"],[1,"foresight"],[15,"rock-smash"],[19,"low-kick"],[23,"low-sweep"],[30,"brick-break"]],"l":0},"237":{"t":["fighting"],"b":[50,95,95,35,110,70],"m":[[1,"tackle"],[1,"focus-energy"],[1,"fake-out"],[1,"helping-hand"],[1,"foresight"],[8,"gyro-ball"],[12,"detect"],[13,"pursuit"],[17,"rock-smash"],[21,"triple-kick"],[21,"wide-guard"],[21,"quick-guard"],[26,"low-kick"],[28,"agility"],[31,"low-sweep"],[35,"rapid-spin"],[39,"sucker-punch"],[40,"counter"],[44,"endeavor"],[44,"brick-break"],[48,"dig"],[52,"close-combat"]],"l":0},"238":{"t":["ice","psychic"],"b":[45,30,15,85,65,65],"m":[[1,"lick"],[5,"pound"],[8,"copycat"],[10,"powder-snow"],[15,"confusion"],[19,"icy-wind"],[23,"frost-breath"],[24,"fake-tears"],[28,"covet"],[31,"lucky-chant"],[32,"sing"],[36,"psyshock"],[40,"mean-look"],[41,"psychic"],[44,"perish-song"],[46,"sweet-kiss"],[50,"ice-beam"],[65,"blizzard"]],"l":0},"239":{"t":["electric"],"b":[45,63,37,65,55,95],"m":[[1,"leer"],[1,"quick-attack"],[5,"thunder-shock"],[8,"charge"],[12,"swift"],[17,"charge-beam"],[21,"electroweb"],[24,"screech"],[25,"electro-ball"],[30,"shock-wave"],[35,"thunder-wave"],[39,"thunder-punch"],[43,"discharge"],[44,"light-screen"],[48,"low-kick"],[53,"thunderbolt"],[60,"thunder"],[80,"zap-cannon"]],"l":0},"240":{"t":["fire"],"b":[45,75,37,70,55,83],"m":[[1,"leer"],[1,"smog"],[5,"ember"],[8,"smokescreen"],[12,"clear-smog"],[17,"feint-attack"],[22,"flame-charge"],[24,"scary-face"],[26,"incinerate"],[30,"flame-wheel"],[35,"confuse-ray"],[40,"flame-burst"],[44,"fire-punch"],[44,"sunny-day"],[48,"low-kick"],[53,"flamethrower"],[58,"heat-wave"],[65,"fire-blast"],[85,"flare-blitz"],[90,"overheat"]],"l":0},"241":{"t":["normal"],"b":[95,80,105,40,70,100],"m":[[1,"tackle"],[1,"growl"],[6,"rollout"],[10,"defense-curl"],[15,"stomp"],[15,"bide"],[20,"heal-bell"],[25,"headbutt"],[30,"zen-headbutt"],[35,"mega-punch"],[35,"milk-drink"],[35,"captivate"],[40,"body-slam"],[44,"gyro-ball"],[49,"play-rough"],[50,"charm"],[54,"wake-up-slap"],[58,"high-horsepower"],[75,"mega-kick"]],"l":0},"242":{"t":["normal"],"b":[255,10,10,75,135,55],"m":[[1,"pound"],[1,"defense-curl"],[1,"charm"],[1,"copycat"],[1,"minimize"],[4,"tail-whip"],[5,"growl"],[6,"covet"],[9,"refresh"],[11,"disarming-voice"],[12,"life-dew"],[15,"sweet-kiss"],[19,"echoed-voice"],[20,"bestow"],[24,"hidden-power"],[28,"heal-pulse"],[29,"sing"],[32,"helping-hand"],[33,"fling"],[36,"light-screen"],[37,"tera-blast"],[44,"soft-boiled"],[45,"uproar"],[52,"healing-wish"],[85,"last-resort"]],"l":0},"243":{"t":["electric"],"b":[90,85,75,115,100,115],"m":[[1,"leer"],[1,"quick-attack"],[1,"charge"],[5,"thunder-shock"],[10,"extreme-speed"],[15,"spark"],[18,"calm-mind"],[19,"bite"],[23,"charge-beam"],[24,"roar"],[28,"electroweb"],[33,"shock-wave"],[36,"howl"],[37,"volt-switch"],[42,"crunch"],[47,"thunderbolt"],[51,"extrasensory"],[60,"reflect"],[66,"rain-dance"],[68,"thunder"],[85,"zap-cannon"]],"l":1},"244":{"t":["fire"],"b":[115,115,85,90,75,100],"m":[[1,"leer"],[1,"ember"],[1,"smokescreen"],[5,"stomp"],[9,"extreme-speed"],[14,"flame-wheel"],[18,"calm-mind"],[19,"bite"],[24,"roar"],[30,"fire-fang"],[36,"scary-face"],[42,"crunch"],[48,"extrasensory"],[60,"swagger"],[65,"sacred-fire"],[66,"sunny-day"],[85,"eruption"],[90,"flare-blitz"]],"l":1},"245":{"t":["water"],"b":[100,75,115,90,115,85],"m":[[1,"gust"],[1,"leer"],[1,"mist"],[1,"sheer-cold"],[6,"water-gun"],[10,"bubble-beam"],[14,"extreme-speed"],[18,"calm-mind"],[19,"bite"],[24,"roar"],[29,"aurora-beam"],[33,"waterfall"],[36,"tailwind"],[38,"scald"],[43,"crunch"],[48,"extrasensory"],[54,"surf"],[60,"mirror-coat"],[66,"rain-dance"],[72,"hydro-pump"],[78,"blizzard"]],"l":1},"246":{"t":["rock","ground"],"b":[50,64,50,45,50,41],"m":[[1,"tackle"],[1,"leer"],[6,"rock-throw"],[10,"payback"],[12,"scary-face"],[14,"bite"],[19,"chip-away"],[21,"screech"],[24,"mud-slap"],[28,"sand-tomb"],[32,"mud-shot"],[37,"bulldoze"],[39,"sandstorm"],[42,"rock-slide"],[46,"stomping-tantrum"],[50,"crunch"],[55,"rock-blast"],[60,"dig"],[64,"hyper-beam"],[68,"earthquake"],[73,"stone-edge"],[85,"thrash"]],"l":0},"247":{"t":["rock","ground"],"b":[70,84,70,65,70,51],"m":[[1,"tackle"],[1,"leer"],[6,"rock-throw"],[11,"payback"],[12,"scary-face"],[15,"bite"],[19,"chip-away"],[21,"screech"],[24,"mud-slap"],[29,"sand-tomb"],[30,"iron-defense"],[33,"mud-shot"],[37,"bulldoze"],[42,"rock-slide"],[47,"stomping-tantrum"],[47,"sandstorm"],[51,"dark-pulse"],[55,"crunch"],[60,"rock-blast"],[65,"dig"],[69,"hyper-beam"],[73,"earthquake"],[78,"stone-edge"],[85,"thrash"]],"l":0},"248":{"t":["rock","dark"],"b":[100,134,110,95,100,61],"m":[[1,"tackle"],[1,"leer"],[5,"rock-throw"],[10,"payback"],[12,"scary-face"],[15,"bite"],[19,"chip-away"],[21,"screech"],[23,"mud-slap"],[28,"sand-tomb"],[30,"iron-defense"],[33,"mud-shot"],[37,"bulldoze"],[41,"knock-off"],[46,"rock-slide"],[47,"sandstorm"],[51,"stomping-tantrum"],[55,"crunch"],[59,"rock-blast"],[64,"dig"],[68,"foul-play"],[72,"hyper-beam"],[77,"giga-impact"],[82,"earthquake"],[86,"stone-edge"],[90,"thrash"],[94,"thunder-fang"],[97,"ice-fang"],[100,"fire-fang"]],"l":0},"249":{"t":["psychic","flying"],"b":[106,90,130,90,154,110],"m":[[1,"gust"],[1,"whirlwind"],[5,"weather-ball"],[9,"ancient-power"],[9,"mist"],[15,"acrobatics"],[18,"safeguard"],[20,"air-cutter"],[27,"calm-mind"],[30,"air-slash"],[34,"psychic-noise"],[39,"zen-headbutt"],[44,"dual-wingbeat"],[45,"recover"],[48,"swift"],[50,"punishment"],[52,"fly"],[57,"psychic"],[63,"rain-dance"],[65,"dragon-rush"],[69,"aeroblast"],[74,"hurricane"],[79,"hydro-pump"],[85,"future-sight"],[85,"natural-gift"],[89,"brave-bird"],[94,"sky-attack"]],"l":1},"250":{"t":["fire","flying"],"b":[106,130,90,110,154,90],"m":[[1,"gust"],[1,"whirlwind"],[6,"weather-ball"],[9,"life-dew"],[10,"ancient-power"],[15,"fire-spin"],[18,"safeguard"],[20,"flame-charge"],[25,"incinerate"],[27,"calm-mind"],[30,"mystical-fire"],[36,"extrasensory"],[43,"swift"],[45,"recover"],[47,"flamethrower"],[50,"punishment"],[51,"heat-wave"],[63,"sunny-day"],[65,"sacred-fire"],[85,"future-sight"],[85,"natural-gift"],[89,"brave-bird"],[93,"flare-blitz"],[98,"sky-attack"]],"l":1},"251":{"t":["psychic","grass"],"b":[100,100,100,100,100,100],"m":[[1,"confusion"],[1,"heal-bell"],[10,"magical-leaf"],[10,"safeguard"],[20,"baton-pass"],[30,"ancient-power"],[34,"psycho-cut"],[38,"giga-drain"],[40,"life-dew"],[43,"seed-bomb"],[46,"natural-gift"],[47,"zen-headbutt"],[50,"leech-seed"],[51,"psychic"],[55,"heal-block"],[56,"leaf-blade"],[60,"recover"],[65,"future-sight"],[80,"healing-wish"],[85,"solar-beam"],[89,"solar-blade"],[94,"leaf-storm"],[100,"perish-song"]],"l":1},"252":{"t":["grass"],"b":[40,45,35,65,55,70],"m":[[1,"pound"],[1,"leer"],[5,"leafage"],[10,"mega-drain"],[12,"detect"],[15,"quick-guard"],[15,"magical-leaf"],[19,"pursuit"],[24,"assurance"],[25,"agility"],[27,"double-team"],[29,"giga-drain"],[33,"slam"],[33,"screech"],[36,"endeavor"],[37,"energy-ball"],[50,"leaf-storm"]],"l":0},"253":{"t":["grass"],"b":[50,65,45,85,65,95],"m":[[1,"pound"],[1,"leer"],[5,"leafage"],[10,"mega-drain"],[12,"detect"],[15,"quick-guard"],[15,"magical-leaf"],[19,"pursuit"],[23,"assurance"],[25,"agility"],[28,"giga-drain"],[33,"slam"],[35,"double-team"],[37,"energy-ball"],[41,"fury-cutter"],[45,"screech"],[46,"x-scissor"],[50,"endeavor"],[63,"leaf-storm"]],"l":0},"254":{"t":["grass"],"b":[70,85,65,105,85,120],"m":[[1,"pound"],[1,"leer"],[5,"leafage"],[9,"mega-drain"],[12,"detect"],[15,"quick-guard"],[15,"magical-leaf"],[20,"pursuit"],[24,"assurance"],[25,"agility"],[28,"leaf-blade"],[33,"giga-drain"],[35,"double-team"],[38,"slam"],[42,"screech"],[42,"energy-ball"],[46,"dual-chop"],[49,"endeavor"],[51,"fury-cutter"],[56,"x-scissor"],[63,"leaf-storm"],[70,"night-slash"]],"l":0},"255":{"t":["fire"],"b":[45,60,40,70,50,45],"m":[[1,"scratch"],[1,"growl"],[6,"ember"],[10,"flame-charge"],[12,"detect"],[14,"peck"],[15,"sand-attack"],[19,"incinerate"],[24,"aerial-ace"],[27,"focus-energy"],[28,"slash"],[32,"bounce"],[33,"feather-dance"],[37,"flame-burst"],[41,"mirror-move"],[42,"flamethrower"],[46,"reversal"],[56,"fire-blast"],[76,"overheat"]],"l":0},"256":{"t":["fire","fighting"],"b":[60,85,60,85,60,55],"m":[[1,"scratch"],[1,"growl"],[6,"ember"],[11,"flame-charge"],[12,"detect"],[15,"double-kick"],[15,"sand-attack"],[19,"peck"],[24,"incinerate"],[29,"low-sweep"],[33,"aerial-ace"],[33,"feather-dance"],[35,"focus-energy"],[37,"slash"],[41,"mirror-move"],[42,"flame-burst"],[45,"bulk-up"],[47,"brick-break"],[51,"bounce"],[56,"flamethrower"],[61,"reversal"],[65,"sky-uppercut"],[69,"fire-blast"],[85,"flare-blitz"],[90,"close-combat"],[94,"overheat"]],"l":0},"257":{"t":["fire","fighting"],"b":[80,120,70,110,70,80],"m":[[1,"scratch"],[1,"growl"],[5,"ember"],[10,"flame-charge"],[12,"detect"],[15,"sand-attack"],[15,"double-kick"],[19,"peck"],[23,"incinerate"],[28,"low-sweep"],[33,"aerial-ace"],[33,"feather-dance"],[35,"focus-energy"],[37,"slash"],[41,"mirror-move"],[42,"bulk-up"],[42,"flame-burst"],[47,"brick-break"],[51,"flamethrower"],[55,"bounce"],[60,"blaze-kick"],[65,"reversal"],[69,"sky-uppercut"],[73,"fire-blast"],[85,"overheat"],[88,"flare-blitz"],[92,"brave-bird"],[96,"close-combat"],[100,"high-jump-kick"]],"l":0},"258":{"t":["water"],"b":[50,70,50,50,50,40],"m":[[1,"tackle"],[1,"growl"],[5,"water-gun"],[9,"rock-smash"],[12,"protect"],[12,"foresight"],[14,"mud-slap"],[17,"bide"],[18,"rock-throw"],[20,"mud-sport"],[22,"chilling-water"],[27,"supersonic"],[27,"amnesia"],[32,"water-pulse"],[33,"screech"],[36,"rock-slide"],[36,"endeavor"],[40,"take-down"],[45,"surf"],[50,"waterfall"],[54,"liquidation"]],"l":0},"259":{"t":["water","ground"],"b":[70,85,70,60,70,50],"m":[[1,"tackle"],[1,"growl"],[5,"water-gun"],[9,"rock-smash"],[12,"protect"],[12,"foresight"],[14,"mud-slap"],[17,"bide"],[19,"rock-throw"],[20,"mud-sport"],[23,"mud-shot"],[27,"chilling-water"],[32,"bulldoze"],[35,"amnesia"],[37,"supersonic"],[41,"water-pulse"],[45,"rock-slide"],[45,"screech"],[50,"endeavor"],[50,"surf"],[55,"dig"],[59,"waterfall"],[63,"take-down"],[68,"liquidation"],[73,"earthquake"]],"l":0},"260":{"t":["water","ground"],"b":[100,110,90,85,90,60],"m":[[1,"tackle"],[1,"growl"],[6,"water-gun"],[10,"rock-smash"],[12,"protect"],[12,"foresight"],[14,"mud-slap"],[17,"bide"],[19,"rock-throw"],[20,"mud-sport"],[24,"mud-shot"],[28,"chilling-water"],[32,"flip-turn"],[35,"amnesia"],[37,"bulldoze"],[42,"supersonic"],[46,"rock-slide"],[49,"screech"],[50,"surf"],[55,"dig"],[56,"endeavor"],[60,"waterfall"],[64,"take-down"],[68,"liquidation"],[73,"high-horsepower"],[78,"hammer-arm"],[82,"earthquake"]],"l":0},"261":{"t":["dark"],"b":[35,55,35,30,30,35],"m":[[1,"tackle"],[4,"howl"],[7,"sand-attack"],[10,"bite"],[13,"leer"],[13,"odor-sleuth"],[15,"mud-slap"],[16,"roar"],[19,"swagger"],[25,"scary-face"],[28,"taunt"],[28,"embargo"],[28,"headbutt"],[32,"lash-out"],[34,"yawn"],[37,"crunch"],[42,"take-down"],[46,"play-rough"],[50,"foul-play"]],"l":0},"262":{"t":["dark"],"b":[70,90,70,60,60,70],"m":[[1,"tackle"],[5,"snarl"],[7,"sand-attack"],[10,"bite"],[13,"leer"],[13,"howl"],[13,"odor-sleuth"],[15,"mud-slap"],[16,"roar"],[20,"swagger"],[28,"scary-face"],[28,"embargo"],[28,"headbutt"],[32,"lash-out"],[36,"taunt"],[37,"crunch"],[44,"yawn"],[45,"foul-play"],[49,"take-down"],[56,"play-rough"]],"l":0},"263":{"t":["normal"],"b":[38,30,41,30,41,60],"m":[[1,"tackle"],[1,"growl"],[3,"sand-attack"],[6,"tail-whip"],[9,"covet"],[13,"headbutt"],[13,"odor-sleuth"],[15,"baby-doll-eyes"],[17,"mud-sport"],[18,"pin-missile"],[21,"rest"],[24,"take-down"],[25,"bestow"],[28,"fling"],[32,"flail"],[33,"belly-drum"],[50,"double-edge"]],"l":0},"264":{"t":["normal"],"b":[78,70,61,50,61,100],"m":[[1,"tackle"],[1,"growl"],[3,"sand-attack"],[6,"tail-whip"],[9,"covet"],[13,"headbutt"],[13,"odor-sleuth"],[15,"hone-claws"],[15,"baby-doll-eyes"],[17,"mud-sport"],[18,"pin-missile"],[23,"slash"],[23,"rest"],[25,"bestow"],[28,"take-down"],[33,"fling"],[38,"flail"],[43,"belly-drum"],[58,"double-edge"]],"l":0},"265":{"t":["bug"],"b":[45,45,35,20,30,20],"m":[[1,"tackle"],[1,"string-shot"],[6,"poison-sting"],[15,"bug-bite"]],"l":0},"266":{"t":["bug"],"b":[50,35,55,25,25,15],"m":[[1,"tackle"],[1,"string-shot"],[6,"poison-sting"],[7,"harden"],[15,"bug-bite"]],"l":0},"267":{"t":["bug","flying"],"b":[60,70,50,100,50,65],"m":[[1,"tackle"],[1,"string-shot"],[5,"poison-sting"],[7,"harden"],[10,"gust"],[15,"absorb"],[17,"morning-sun"],[19,"aerial-ace"],[23,"bug-bite"],[27,"attract"],[28,"struggle-bug"],[30,"whirlwind"],[33,"stun-spore"],[37,"air-cutter"],[37,"protect"],[40,"quiver-dance"],[41,"mega-drain"],[46,"leech-life"],[51,"silver-wind"],[55,"giga-drain"],[59,"bug-buzz"]],"l":0},"268":{"t":["bug"],"b":[50,35,55,25,25,15],"m":[[1,"tackle"],[1,"string-shot"],[5,"poison-sting"],[7,"harden"],[15,"bug-bite"]],"l":0},"269":{"t":["bug","poison"],"b":[60,50,70,50,90,65],"m":[[1,"tackle"],[1,"string-shot"],[6,"poison-sting"],[7,"harden"],[10,"gust"],[14,"confusion"],[17,"moonlight"],[19,"bug-bite"],[24,"poison-powder"],[27,"light-screen"],[28,"venoshock"],[30,"whirlwind"],[32,"psybeam"],[37,"leech-life"],[37,"protect"],[40,"quiver-dance"],[42,"toxic"],[46,"bug-buzz"],[51,"sludge-bomb"]],"l":0},"270":{"t":["water","grass"],"b":[40,30,30,40,50,30],"m":[[1,"growl"],[1,"astonish"],[6,"absorb"],[9,"mist"],[11,"water-gun"],[12,"natural-gift"],[15,"mega-drain"],[19,"grassy-glide"],[24,"chilling-water"],[24,"leech-seed"],[24,"nature-power"],[29,"magical-leaf"],[33,"water-pulse"],[33,"rain-dance"],[38,"flail"],[43,"bubble-beam"],[47,"giga-drain"],[51,"scald"],[56,"zen-headbutt"],[61,"energy-ball"],[65,"surf"],[69,"solar-beam"]],"l":0},"271":{"t":["water","grass"],"b":[60,50,50,60,70,50],"m":[[1,"growl"],[1,"astonish"],[5,"absorb"],[9,"mist"],[10,"water-gun"],[12,"natural-gift"],[15,"mega-drain"],[16,"fake-out"],[19,"grassy-glide"],[20,"water-sport"],[24,"chilling-water"],[24,"nature-power"],[29,"magical-leaf"],[30,"leech-seed"],[33,"water-pulse"],[33,"rain-dance"],[37,"flail"],[42,"fury-swipes"],[47,"bubble-beam"],[51,"scald"],[55,"uproar"],[60,"knock-off"],[65,"giga-drain"],[69,"surf"],[73,"zen-headbutt"],[78,"energy-ball"],[83,"hydro-pump"],[87,"solar-beam"]],"l":0},"272":{"t":["water","grass"],"b":[80,70,70,90,100,70],"m":[[1,"growl"],[1,"astonish"],[5,"absorb"],[9,"mist"],[10,"water-gun"],[12,"natural-gift"],[15,"mega-drain"],[16,"fake-out"],[19,"grassy-glide"],[20,"water-sport"],[23,"chilling-water"],[24,"nature-power"],[28,"magical-leaf"],[30,"leech-seed"],[33,"water-pulse"],[33,"rain-dance"],[37,"flail"],[41,"fury-swipes"],[46,"bubble-beam"],[51,"scald"],[55,"uproar"],[59,"knock-off"],[64,"giga-drain"],[69,"surf"],[73,"zen-headbutt"],[77,"energy-ball"],[82,"hydro-pump"],[87,"solar-beam"],[91,"leaf-storm"]],"l":0},"273":{"t":["grass"],"b":[40,40,50,30,30,30],"m":[[1,"tackle"],[1,"harden"],[1,"bide"],[5,"absorb"],[9,"astonish"],[9,"growth"],[14,"rollout"],[19,"mega-drain"],[21,"nature-power"],[23,"trailblaze"],[24,"sunny-day"],[27,"grassy-glide"],[27,"synthesis"],[32,"payback"],[37,"headbutt"],[41,"giga-drain"],[45,"sucker-punch"],[50,"bullet-seed"],[55,"seed-bomb"],[59,"solar-beam"],[70,"leaf-storm"],[85,"explosion"]],"l":0},"274":{"t":["grass","dark"],"b":[70,70,40,60,40,60],"m":[[1,"tackle"],[1,"harden"],[1,"bide"],[5,"absorb"],[9,"growth"],[9,"torment"],[9,"astonish"],[12,"fake-out"],[13,"rollout"],[17,"beat-up"],[21,"fling"],[21,"nature-power"],[25,"snarl"],[29,"trailblaze"],[30,"synthesis"],[32,"swagger"],[33,"grassy-glide"],[36,"sunny-day"],[37,"thief"],[41,"knock-off"],[45,"razor-wind"],[49,"headbutt"],[53,"razor-leaf"],[57,"giga-drain"],[61,"lash-out"],[65,"bullet-seed"],[69,"seed-bomb"],[73,"extrasensory"],[77,"foul-play"],[81,"leaf-blade"],[85,"explosion"],[85,"solar-beam"],[89,"leaf-storm"],[93,"solar-blade"]],"l":0},"275":{"t":["grass","dark"],"b":[90,100,60,90,60,80],"m":[[1,"tackle"],[1,"harden"],[1,"bide"],[5,"absorb"],[9,"growth"],[9,"torment"],[9,"astonish"],[12,"fake-out"],[13,"rollout"],[17,"beat-up"],[21,"fling"],[21,"nature-power"],[25,"snarl"],[29,"trailblaze"],[30,"synthesis"],[32,"swagger"],[33,"grassy-glide"],[36,"sunny-day"],[37,"thief"],[41,"knock-off"],[45,"razor-wind"],[49,"razor-leaf"],[53,"giga-drain"],[57,"lash-out"],[61,"bullet-seed"],[65,"throat-chop"],[69,"seed-bomb"],[73,"extrasensory"],[77,"foul-play"],[81,"leaf-blade"],[85,"hurricane"],[85,"explosion"],[89,"solar-beam"],[93,"leaf-storm"],[97,"solar-blade"]],"l":0},"276":{"t":["normal","flying"],"b":[40,55,30,30,30,85],"m":[[1,"growl"],[1,"peck"],[5,"focus-energy"],[9,"quick-attack"],[14,"wing-attack"],[17,"double-team"],[25,"quick-guard"],[29,"agility"],[30,"facade"],[37,"endeavor"],[45,"reversal"],[65,"brave-bird"]],"l":0},"277":{"t":["normal","flying"],"b":[60,85,60,75,50,125],"m":[[1,"growl"],[1,"peck"],[5,"focus-energy"],[9,"quick-attack"],[13,"wing-attack"],[17,"double-team"],[18,"hidden-power"],[27,"quick-guard"],[30,"facade"],[33,"agility"],[34,"air-slash"],[45,"endeavor"],[53,"reversal"],[73,"brave-bird"]],"l":0},"278":{"t":["water","flying"],"b":[40,30,30,55,30,85],"m":[[1,"growl"],[1,"water-gun"],[6,"quick-attack"],[10,"supersonic"],[15,"wing-attack"],[20,"chilling-water"],[24,"brine"],[26,"agility"],[28,"air-cutter"],[33,"pursuit"],[35,"mist"],[38,"air-slash"],[40,"roost"],[42,"scald"],[46,"surf"],[65,"hurricane"],[70,"hydro-pump"]],"l":0},"279":{"t":["water","flying"],"b":[60,50,100,95,70,65],"m":[[1,"growl"],[1,"water-gun"],[6,"quick-attack"],[10,"supersonic"],[15,"wing-attack"],[20,"chilling-water"],[25,"protect"],[25,"air-cutter"],[26,"agility"],[28,"stockpile"],[28,"spit-up"],[28,"swallow"],[29,"brine"],[33,"payback"],[38,"air-slash"],[41,"mist"],[43,"scald"],[44,"tailwind"],[47,"fling"],[48,"roost"],[51,"surf"],[65,"hurricane"],[70,"hydro-pump"]],"l":0},"280":{"t":["psychic","fairy"],"b":[28,25,25,45,35,40],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[11,"hypnosis"],[14,"lucky-chant"],[15,"draining-kiss"],[15,"teleport"],[19,"magical-leaf"],[21,"life-dew"],[24,"psybeam"],[24,"charm"],[27,"calm-mind"],[29,"imprison"],[30,"dazzling-gleam"],[33,"heal-pulse"],[34,"psychic"],[50,"future-sight"],[65,"dream-eater"]],"l":0},"281":{"t":["psychic","fairy"],"b":[38,35,35,65,55,50],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[11,"hypnosis"],[14,"lucky-chant"],[15,"teleport"],[16,"draining-kiss"],[20,"magical-leaf"],[23,"life-dew"],[24,"psybeam"],[28,"charm"],[29,"imprison"],[30,"dazzling-gleam"],[33,"calm-mind"],[38,"psychic"],[43,"heal-pulse"],[58,"future-sight"],[65,"dream-eater"]],"l":0},"282":{"t":["psychic","fairy"],"b":[68,65,65,125,115,80],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[10,"hypnosis"],[14,"lucky-chant"],[15,"draining-kiss"],[15,"teleport"],[20,"magical-leaf"],[23,"life-dew"],[24,"psybeam"],[28,"wish"],[28,"charm"],[29,"imprison"],[31,"dazzling-gleam"],[35,"calm-mind"],[42,"psychic"],[43,"heal-pulse"],[44,"captivate"],[49,"moonblast"],[65,"dream-eater"],[69,"future-sight"]],"l":0},"283":{"t":["bug","water"],"b":[40,30,32,50,52,65],"m":[[1,"water-gun"],[6,"quick-attack"],[9,"sweet-scent"],[14,"soak"],[14,"water-sport"],[15,"infestation"],[19,"struggle-bug"],[22,"agility"],[24,"chilling-water"],[25,"mist"],[25,"haze"],[29,"water-pulse"],[33,"bubble-beam"],[35,"baton-pass"],[38,"scald"],[38,"sticky-web"],[45,"surf"],[49,"bug-buzz"],[65,"hydro-pump"]],"l":0},"284":{"t":["bug","flying"],"b":[70,60,62,100,82,80],"m":[[1,"water-gun"],[6,"quick-attack"],[9,"sweet-scent"],[14,"soak"],[14,"water-sport"],[15,"infestation"],[19,"acrobatics"],[22,"scary-face"],[22,"agility"],[24,"aerial-ace"],[25,"mist"],[25,"haze"],[29,"struggle-bug"],[33,"chilling-water"],[35,"baton-pass"],[37,"water-pulse"],[38,"sticky-web"],[42,"gust"],[47,"bubble-beam"],[48,"whirlwind"],[51,"air-cutter"],[52,"quiver-dance"],[55,"stun-spore"],[60,"scald"],[65,"silver-wind"],[69,"air-slash"],[73,"supersonic"],[78,"giga-drain"],[83,"bug-buzz"],[87,"surf"],[91,"hurricane"],[96,"hydro-pump"]],"l":0},"285":{"t":["grass"],"b":[60,40,60,40,60,35],"m":[[1,"absorb"],[6,"tackle"],[8,"leech-seed"],[11,"stun-spore"],[15,"mega-drain"],[19,"magical-leaf"],[22,"worry-seed"],[24,"headbutt"],[29,"poison-powder"],[29,"growth"],[33,"giga-drain"],[37,"bullet-seed"],[42,"toxic"],[47,"seed-bomb"],[51,"spore"],[55,"energy-ball"],[65,"solar-beam"]],"l":0},"286":{"t":["grass","fighting"],"b":[60,130,80,60,60,70],"m":[[1,"absorb"],[5,"tackle"],[8,"leech-seed"],[10,"stun-spore"],[15,"mach-punch"],[19,"mega-drain"],[22,"counter"],[23,"magical-leaf"],[28,"low-kick"],[29,"growth"],[33,"low-sweep"],[33,"worry-seed"],[33,"mind-reader"],[37,"headbutt"],[41,"poison-powder"],[46,"giga-drain"],[51,"drain-punch"],[55,"bullet-seed"],[59,"toxic"],[64,"sky-uppercut"],[69,"spore"],[73,"seed-bomb"],[77,"dynamic-punch"],[84,"close-combat"],[85,"focus-punch"]],"l":0},"287":{"t":["normal"],"b":[60,60,60,35,35,30],"m":[[1,"scratch"],[1,"yawn"],[6,"encore"],[9,"slack-off"],[14,"rest"],[14,"feint-attack"],[17,"amnesia"],[18,"headbutt"],[25,"throat-chop"],[30,"counter"],[30,"strength"],[34,"flail"],[38,"play-rough"],[45,"body-slam"],[50,"take-down"]],"l":0},"288":{"t":["normal"],"b":[80,80,80,55,55,90],"m":[[1,"scratch"],[1,"yawn"],[6,"encore"],[9,"uproar"],[9,"slack-off"],[14,"rest"],[14,"feint-attack"],[17,"endure"],[17,"amnesia"],[18,"headbutt"],[27,"throat-chop"],[32,"strength"],[33,"counter"],[36,"flail"],[40,"play-rough"],[45,"reversal"],[50,"body-slam"],[54,"take-down"],[65,"double-edge"],[85,"focus-punch"]],"l":0},"289":{"t":["normal"],"b":[150,100,100,60,65,60],"m":[[1,"scratch"],[1,"yawn"],[6,"encore"],[9,"uproar"],[9,"slack-off"],[14,"fury-swipes"],[14,"rest"],[17,"amnesia"],[17,"endure"],[18,"feint-attack"],[22,"headbutt"],[27,"throat-chop"],[32,"strength"],[33,"counter"],[36,"swagger"],[38,"play-rough"],[42,"flail"],[47,"reversal"],[51,"fling"],[53,"punishment"],[55,"body-slam"],[60,"take-down"],[65,"hammer-arm"],[85,"mega-kick"],[85,"focus-punch"]],"l":0},"290":{"t":["bug","ground"],"b":[31,45,90,30,30,40],"m":[[1,"scratch"],[1,"sand-attack"],[5,"harden"],[5,"leech-life"],[15,"mud-slap"],[21,"absorb"],[25,"metal-claw"],[29,"bide"],[30,"fury-swipes"],[35,"mind-reader"],[40,"dig"]],"l":0},"291":{"t":["bug","flying"],"b":[61,90,45,50,50,160],"m":[[1,"fury-cutter"],[1,"sand-attack"],[5,"scratch"],[5,"harden"],[9,"leech-life"],[15,"agility"],[15,"mud-slap"],[19,"acrobatics"],[20,"screech"],[20,"double-team"],[23,"aerial-ace"],[28,"absorb"],[29,"bide"],[33,"metal-claw"],[35,"baton-pass"],[37,"fury-swipes"],[41,"dig"],[43,"mind-reader"],[50,"slash"],[57,"swords-dance"]],"l":0},"292":{"t":["bug","ghost"],"b":[1,90,45,30,30,40],"m":[[1,"scratch"],[1,"sand-attack"],[5,"harden"],[5,"leech-life"],[15,"mud-slap"],[20,"hex"],[25,"confuse-ray"],[29,"absorb"],[29,"bide"],[33,"metal-claw"],[37,"grudge"],[38,"shadow-sneak"],[41,"heal-block"],[43,"shadow-claw"],[43,"mind-reader"],[47,"fury-swipes"],[51,"dig"],[57,"spite"],[60,"phantom-force"]],"l":0},"293":{"t":["normal"],"b":[64,51,23,51,23,28],"m":[[1,"astonish"],[6,"pound"],[10,"howl"],[15,"rest"],[15,"sleep-talk"],[15,"hidden-power"],[21,"stomp"],[25,"roar"],[30,"facade"],[35,"mega-punch"],[39,"supersonic"],[40,"screech"],[43,"uproar"],[55,"mega-kick"],[85,"synchronoise"]],"l":0},"294":{"t":["normal"],"b":[84,71,43,71,43,48],"m":[[1,"astonish"],[6,"pound"],[10,"howl"],[15,"rest"],[15,"sleep-talk"],[15,"hidden-power"],[20,"bite"],[24,"stomp"],[29,"roar"],[30,"facade"],[35,"mega-punch"],[39,"supersonic"],[43,"uproar"],[50,"screech"],[63,"mega-kick"],[85,"synchronoise"]],"l":0},"295":{"t":["normal"],"b":[104,91,63,91,73,68],"m":[[1,"astonish"],[5,"pound"],[10,"howl"],[15,"rest"],[15,"sleep-talk"],[15,"hidden-power"],[20,"bite"],[24,"stomp"],[28,"crunch"],[29,"roar"],[33,"facade"],[38,"mega-punch"],[42,"supersonic"],[46,"uproar"],[54,"screech"],[65,"hyper-beam"],[85,"synchronoise"],[85,"mega-kick"],[89,"boomburst"]],"l":0},"296":{"t":["fighting"],"b":[72,60,30,20,30,25],"m":[[1,"tackle"],[1,"focus-energy"],[4,"sand-attack"],[7,"arm-thrust"],[10,"fake-out"],[13,"force-palm"],[16,"whirlwind"],[18,"low-sweep"],[22,"bulk-up"],[23,"knock-off"],[25,"belly-drum"],[27,"vital-throw"],[28,"detect"],[31,"smelling-salts"],[36,"brick-break"],[37,"endure"],[40,"body-press"],[44,"seismic-toss"],[49,"reversal"],[54,"heavy-slam"],[66,"close-combat"],[85,"focus-punch"]],"l":0},"297":{"t":["fighting"],"b":[144,120,60,40,60,50],"m":[[1,"tackle"],[1,"focus-energy"],[4,"sand-attack"],[7,"arm-thrust"],[10,"fake-out"],[13,"force-palm"],[16,"whirlwind"],[17,"low-sweep"],[22,"knock-off"],[22,"bulk-up"],[26,"belly-drum"],[26,"vital-throw"],[30,"detect"],[30,"smelling-salts"],[35,"brick-break"],[40,"body-press"],[42,"endure"],[44,"seismic-toss"],[50,"reversal"],[55,"heavy-slam"],[74,"close-combat"],[85,"focus-punch"],[85,"headlong-rush"]],"l":0},"298":{"t":["normal","fairy"],"b":[50,20,40,20,40,20],"m":[[1,"tail-whip"],[1,"water-gun"],[1,"splash"],[3,"helping-hand"],[5,"water-sport"],[6,"bubble-beam"],[9,"charm"],[12,"slam"],[16,"draining-kiss"],[21,"bounce"],[30,"alluring-voice"],[45,"body-slam"],[49,"take-down"]],"l":0},"299":{"t":["rock"],"b":[30,45,135,45,90,30],"m":[[1,"tackle"],[4,"harden"],[7,"block"],[10,"rock-throw"],[15,"thunder-wave"],[16,"rest"],[19,"rock-tomb"],[23,"spark"],[28,"rock-slide"],[33,"power-gem"],[34,"sandstorm"],[37,"discharge"],[41,"earth-power"],[43,"lock-on"],[57,"stone-edge"],[77,"zap-cannon"],[85,"meteor-beam"]],"l":0},"300":{"t":["normal"],"b":[50,45,45,35,35,50],"m":[[1,"tail-whip"],[1,"growl"],[1,"fake-out"],[4,"tackle"],[4,"foresight"],[8,"sing"],[10,"attract"],[13,"disarming-voice"],[18,"hidden-power"],[19,"copycat"],[22,"fury-swipes"],[25,"charm"],[26,"payback"],[31,"feint-attack"],[31,"assist"],[36,"wake-up-slap"],[37,"heal-bell"],[40,"secret-power"],[43,"baby-doll-eyes"],[43,"captivate"],[46,"play-rough"],[66,"double-edge"]],"l":0},"301":{"t":["normal"],"b":[70,65,65,55,55,90],"m":[[1,"tail-whip"],[1,"growl"],[1,"fake-out"],[4,"tackle"],[4,"foresight"],[8,"sing"],[10,"attract"],[13,"disarming-voice"],[18,"hidden-power"],[19,"copycat"],[23,"fury-swipes"],[25,"charm"],[27,"payback"],[31,"feint-attack"],[31,"assist"],[36,"wake-up-slap"],[37,"heal-bell"],[41,"secret-power"],[43,"baby-doll-eyes"],[43,"captivate"],[45,"strength"],[49,"play-rough"],[66,"double-edge"]],"l":0},"302":{"t":["dark","ghost"],"b":[50,75,75,65,65,50],"m":[[1,"scratch"],[1,"leer"],[4,"foresight"],[6,"astonish"],[10,"confuse-ray"],[12,"fake-out"],[14,"shadow-sneak"],[15,"disable"],[18,"detect"],[19,"fling"],[24,"payback"],[24,"punishment"],[28,"hex"],[30,"quash"],[32,"thief"],[36,"mean-look"],[37,"night-shade"],[41,"fury-swipes"],[45,"knock-off"],[50,"lash-out"],[55,"throat-chop"],[59,"shadow-claw"],[63,"power-gem"],[68,"zen-headbutt"],[73,"phantom-force"],[77,"foul-play"],[81,"poltergeist"]],"l":0},"303":{"t":["steel","fairy"],"b":[50,85,85,55,55,50],"m":[[1,"growl"],[1,"astonish"],[6,"fairy-wind"],[8,"baton-pass"],[12,"bite"],[16,"draining-kiss"],[16,"stockpile"],[16,"spit-up"],[16,"swallow"],[20,"vice-grip"],[24,"iron-defense"],[25,"sucker-punch"],[29,"crunch"],[32,"sweet-scent"],[33,"flash-cannon"],[38,"iron-head"],[40,"taunt"],[44,"fake-tears"],[48,"play-rough"]],"l":0},"304":{"t":["steel","rock"],"b":[50,70,100,40,40,30],"m":[[1,"tackle"],[1,"harden"],[5,"mud-slap"],[10,"metal-claw"],[12,"roar"],[14,"rock-tomb"],[18,"headbutt"],[20,"protect"],[24,"rock-slide"],[29,"iron-head"],[33,"metal-sound"],[36,"take-down"],[40,"autotomize"],[48,"iron-defense"],[52,"heavy-slam"],[60,"metal-burst"],[65,"iron-tail"],[85,"double-edge"]],"l":0},"305":{"t":["steel","rock"],"b":[60,90,140,50,50,40],"m":[[1,"tackle"],[1,"harden"],[5,"mud-slap"],[10,"metal-claw"],[12,"roar"],[15,"rock-tomb"],[19,"headbutt"],[20,"protect"],[24,"rock-slide"],[29,"iron-head"],[34,"rock-blast"],[35,"metal-sound"],[40,"take-down"],[46,"autotomize"],[58,"iron-defense"],[60,"heavy-slam"],[65,"iron-tail"],[70,"stone-edge"],[76,"metal-burst"],[85,"double-edge"]],"l":0},"306":{"t":["steel","rock"],"b":[70,110,180,60,60,50],"m":[[1,"tackle"],[1,"harden"],[5,"mud-slap"],[9,"metal-claw"],[12,"roar"],[14,"rock-tomb"],[19,"headbutt"],[20,"protect"],[24,"rock-slide"],[28,"iron-head"],[33,"rock-blast"],[35,"metal-sound"],[40,"take-down"],[48,"autotomize"],[60,"iron-tail"],[64,"iron-defense"],[65,"stone-edge"],[72,"heavy-slam"],[85,"double-edge"],[88,"metal-burst"],[90,"head-smash"]],"l":0},"307":{"t":["fighting","psychic"],"b":[30,40,55,40,55,60],"m":[[1,"work-up"],[1,"bide"],[1,"pound"],[4,"meditate"],[6,"confusion"],[9,"detect"],[10,"low-kick"],[12,"endure"],[15,"low-sweep"],[20,"swagger"],[20,"hidden-power"],[23,"calm-mind"],[25,"psybeam"],[25,"mind-reader"],[29,"zen-headbutt"],[31,"psych-up"],[33,"acupressure"],[36,"power-trick"],[39,"reversal"],[41,"recover"],[44,"counter"],[45,"psychic"],[65,"high-jump-kick"]],"l":0},"308":{"t":["fighting","psychic"],"b":[60,100,75,60,75,80],"m":[[1,"confusion"],[1,"work-up"],[1,"bide"],[4,"meditate"],[6,"pound"],[9,"detect"],[11,"low-kick"],[12,"endure"],[15,"low-sweep"],[20,"swagger"],[20,"hidden-power"],[23,"calm-mind"],[25,"psybeam"],[25,"mind-reader"],[30,"zen-headbutt"],[31,"psych-up"],[33,"acupressure"],[36,"power-trick"],[39,"reversal"],[45,"fire-punch"],[47,"recover"],[50,"ice-punch"],[53,"counter"],[55,"thunder-punch"],[59,"axe-kick"],[79,"high-jump-kick"]],"l":0},"309":{"t":["electric"],"b":[40,45,40,65,40,65],"m":[[1,"tackle"],[4,"leer"],[5,"thunder-wave"],[8,"howl"],[13,"spark"],[16,"odor-sleuth"],[18,"charge-beam"],[22,"electro-ball"],[26,"shock-wave"],[28,"roar"],[31,"bite"],[35,"volt-switch"],[36,"charge"],[39,"discharge"],[52,"thunder"]],"l":0},"310":{"t":["electric"],"b":[70,75,60,105,60,105],"m":[[1,"tackle"],[4,"leer"],[5,"thunder-wave"],[8,"howl"],[13,"spark"],[16,"odor-sleuth"],[18,"charge-beam"],[22,"electro-ball"],[26,"shock-wave"],[30,"roar"],[31,"bite"],[36,"volt-switch"],[40,"discharge"],[42,"charge"],[46,"fire-fang"],[56,"thunder"],[60,"electric-terrain"]],"l":0},"311":{"t":["electric"],"b":[60,50,40,85,75,95],"m":[[1,"growl"],[1,"play-nice"],[1,"nuzzle"],[4,"helping-hand"],[5,"quick-attack"],[9,"thunder-wave"],[10,"encore"],[13,"switcheroo"],[13,"skill-swap"],[13,"bestow"],[14,"spark"],[19,"charge-beam"],[22,"copycat"],[23,"electroweb"],[25,"charm"],[26,"charge"],[27,"shock-wave"],[32,"swift"],[34,"baton-pass"],[35,"fake-tears"],[37,"electro-ball"],[37,"agility"],[41,"volt-switch"],[45,"discharge"],[46,"nasty-plot"],[49,"entrainment"],[51,"thunder"],[85,"last-resort"]],"l":0},"312":{"t":["electric"],"b":[60,40,50,75,85,95],"m":[[1,"growl"],[1,"play-nice"],[1,"nuzzle"],[4,"helping-hand"],[6,"quick-attack"],[10,"thunder-wave"],[10,"encore"],[13,"switcheroo"],[14,"spark"],[19,"charge-beam"],[21,"charm"],[22,"copycat"],[24,"electroweb"],[25,"fake-tears"],[26,"charge"],[28,"shock-wave"],[32,"swift"],[34,"baton-pass"],[37,"electro-ball"],[37,"agility"],[40,"trump-card"],[42,"volt-switch"],[46,"discharge"],[46,"nasty-plot"],[49,"entrainment"],[51,"thunder"],[85,"last-resort"]],"l":0},"313":{"t":["bug"],"b":[65,73,75,47,85,85],"m":[[1,"tackle"],[1,"flash"],[1,"play-nice"],[5,"double-team"],[8,"confuse-ray"],[15,"struggle-bug"],[19,"pounce"],[19,"moonlight"],[22,"tail-glow"],[23,"bug-bite"],[26,"protect"],[26,"encore"],[29,"zen-headbutt"],[33,"helping-hand"],[34,"u-turn"],[38,"lunge"],[42,"play-rough"],[60,"double-edge"]],"l":0},"314":{"t":["bug"],"b":[65,47,75,73,85,85],"m":[[1,"tackle"],[1,"play-nice"],[5,"sweet-scent"],[9,"charm"],[15,"struggle-bug"],[19,"moonlight"],[20,"silver-wind"],[22,"wish"],[26,"encore"],[29,"flatter"],[33,"zen-headbutt"],[36,"helping-hand"],[40,"bug-buzz"],[44,"play-rough"],[49,"covet"]],"l":0},"315":{"t":["grass","poison"],"b":[50,60,45,100,80,65],"m":[[1,"absorb"],[1,"growth"],[1,"worry-seed"],[5,"stun-spore"],[7,"water-sport"],[9,"mega-drain"],[10,"leech-seed"],[14,"poison-sting"],[19,"magical-leaf"],[20,"toxic-spikes"],[22,"grass-whistle"],[23,"grass-knot"],[25,"sweet-scent"],[27,"venoshock"],[32,"giga-drain"],[35,"synthesis"],[40,"toxic"],[45,"sludge-bomb"],[50,"aromatherapy"],[50,"energy-ball"],[55,"ingrain"],[65,"petal-dance"],[85,"leaf-storm"]],"l":0},"316":{"t":["poison"],"b":[70,43,53,43,53,40],"m":[[1,"pound"],[5,"yawn"],[8,"poison-gas"],[12,"sludge"],[12,"amnesia"],[20,"encore"],[25,"toxic"],[28,"stockpile"],[28,"spit-up"],[28,"swallow"],[30,"poison-jab"],[34,"sludge-bomb"],[36,"gastro-acid"],[44,"pain-split"],[44,"wring-out"],[45,"sludge-wave"],[65,"gunk-shot"],[85,"belch"]],"l":0},"317":{"t":["poison"],"b":[100,73,83,73,83,55],"m":[[1,"pound"],[5,"yawn"],[6,"body-slam"],[10,"poison-gas"],[12,"amnesia"],[14,"sludge"],[20,"encore"],[25,"toxic"],[30,"stockpile"],[30,"spit-up"],[30,"swallow"],[30,"poison-jab"],[37,"sludge-bomb"],[42,"gastro-acid"],[44,"pain-split"],[44,"wring-out"],[45,"sludge-wave"],[65,"gunk-shot"],[85,"belch"]],"l":0},"318":{"t":["water","dark"],"b":[45,90,20,65,20,65],"m":[[1,"leer"],[1,"aqua-jet"],[6,"rage"],[8,"focus-energy"],[11,"poison-fang"],[12,"scary-face"],[15,"water-pulse"],[19,"brine"],[24,"assurance"],[24,"screech"],[28,"swagger"],[29,"ice-fang"],[33,"waterfall"],[36,"agility"],[37,"crunch"],[42,"liquidation"],[47,"take-down"]],"l":0},"319":{"t":["water","dark"],"b":[70,120,40,95,40,95],"m":[[1,"leer"],[1,"aqua-jet"],[5,"rage"],[8,"focus-energy"],[10,"poison-fang"],[12,"scary-face"],[15,"water-pulse"],[19,"brine"],[23,"assurance"],[24,"screech"],[28,"ice-fang"],[28,"swagger"],[33,"slash"],[37,"dark-pulse"],[40,"agility"],[41,"waterfall"],[46,"crunch"],[51,"liquidation"],[55,"take-down"],[56,"taunt"],[65,"hydro-pump"],[85,"skull-bash"]],"l":0},"320":{"t":["water"],"b":[130,70,35,70,35,60],"m":[[1,"splash"],[3,"growl"],[6,"astonish"],[10,"rollout"],[14,"water-gun"],[15,"mist"],[19,"water-pulse"],[24,"heavy-slam"],[28,"brine"],[32,"dive"],[37,"bounce"],[39,"rest"],[42,"body-slam"],[42,"amnesia"],[56,"hydro-pump"],[76,"water-spout"]],"l":0},"321":{"t":["water"],"b":[170,90,45,90,45,60],"m":[[1,"splash"],[3,"growl"],[6,"astonish"],[11,"rollout"],[15,"mist"],[15,"water-gun"],[19,"water-pulse"],[24,"heavy-slam"],[29,"brine"],[33,"dive"],[37,"bounce"],[39,"rest"],[42,"body-slam"],[44,"amnesia"],[56,"hydro-pump"],[76,"water-spout"]],"l":0},"322":{"t":["fire","ground"],"b":[60,60,40,65,45,35],"m":[[1,"tackle"],[1,"growl"],[6,"ember"],[8,"focus-energy"],[12,"bulldoze"],[16,"magnitude"],[19,"amnesia"],[20,"incinerate"],[25,"flame-burst"],[29,"curse"],[30,"lava-plume"],[34,"earth-power"],[36,"yawn"],[39,"take-down"],[44,"flamethrower"],[48,"heat-wave"],[65,"earthquake"],[70,"fire-blast"],[85,"double-edge"],[89,"flare-blitz"],[93,"overheat"]],"l":0},"323":{"t":["fire","ground"],"b":[70,100,70,105,75,40],"m":[[1,"tackle"],[1,"growl"],[5,"ember"],[8,"focus-energy"],[12,"bulldoze"],[17,"magnitude"],[19,"amnesia"],[21,"incinerate"],[26,"flame-burst"],[29,"curse"],[31,"lava-plume"],[35,"earth-power"],[39,"take-down"],[39,"yawn"],[44,"rock-slide"],[49,"flamethrower"],[53,"heat-wave"],[59,"fissure"],[65,"earthquake"],[70,"fire-blast"],[85,"double-edge"],[89,"flare-blitz"],[93,"overheat"],[98,"eruption"]],"l":0},"324":{"t":["fire"],"b":[70,85,140,85,70,20],"m":[[1,"smog"],[4,"withdraw"],[5,"ember"],[10,"rapid-spin"],[12,"smokescreen"],[15,"flame-charge"],[19,"incinerate"],[23,"clear-smog"],[24,"protect"],[28,"lava-plume"],[33,"body-slam"],[36,"iron-defense"],[40,"flamethrower"],[44,"curse"],[48,"heat-wave"],[52,"amnesia"],[60,"shell-smash"],[65,"inferno"],[85,"eruption"]],"l":0},"325":{"t":["psychic"],"b":[60,25,35,70,80,60],"m":[[1,"splash"],[7,"confusion"],[10,"growl"],[10,"odor-sleuth"],[14,"psybeam"],[18,"psych-up"],[21,"magic-coat"],[22,"confuse-ray"],[29,"rest"],[29,"power-gem"],[33,"snore"],[34,"expanding-force"],[40,"payback"],[44,"psychic"],[50,"bounce"],[70,"future-sight"]],"l":0},"326":{"t":["psychic"],"b":[80,45,65,90,110,80],"m":[[1,"splash"],[7,"confusion"],[10,"growl"],[10,"odor-sleuth"],[14,"psybeam"],[18,"psych-up"],[21,"magic-coat"],[22,"confuse-ray"],[29,"power-gem"],[32,"teeter-dance"],[34,"expanding-force"],[35,"rest"],[35,"snore"],[46,"payback"],[52,"psychic"],[60,"bounce"],[80,"future-sight"]],"l":0},"327":{"t":["normal"],"b":[60,60,60,60,60,60],"m":[[1,"tackle"],[5,"copycat"],[10,"teeter-dance"],[10,"feint-attack"],[15,"psybeam"],[19,"hidden-power"],[23,"hypnosis"],[28,"body-slam"],[33,"sucker-punch"],[37,"uproar"],[41,"psych-up"],[50,"flail"],[70,"double-edge"]],"l":0},"328":{"t":["ground"],"b":[45,100,45,45,45,10],"m":[[1,"sand-attack"],[1,"astonish"],[1,"bide"],[4,"laser-focus"],[5,"feint-attack"],[12,"mud-slap"],[17,"mud-shot"],[21,"rock-slide"],[25,"sand-tomb"],[30,"bulldoze"],[32,"sandstorm"],[35,"dig"],[39,"crunch"],[44,"feint"],[48,"fissure"],[49,"hyper-beam"],[63,"earthquake"],[83,"superpower"]],"l":0},"329":{"t":["ground","dragon"],"b":[50,70,50,50,50,70],"m":[[1,"sand-attack"],[1,"astonish"],[1,"bide"],[4,"laser-focus"],[5,"feint-attack"],[12,"mud-slap"],[17,"mud-shot"],[22,"dragon-breath"],[24,"screech"],[26,"bulldoze"],[31,"rock-slide"],[32,"sandstorm"],[36,"supersonic"],[40,"dragon-tail"],[44,"dig"],[48,"fissure"],[49,"bug-buzz"],[54,"crunch"],[58,"feint"],[62,"dragon-claw"],[67,"hyper-beam"],[72,"uproar"],[76,"earthquake"],[80,"dragon-rush"],[85,"boomburst"],[90,"outrage"],[94,"superpower"]],"l":0},"330":{"t":["ground","dragon"],"b":[80,100,80,80,80,100],"m":[[1,"sand-attack"],[1,"astonish"],[1,"bide"],[4,"laser-focus"],[6,"feint-attack"],[12,"mud-slap"],[17,"mud-shot"],[22,"dragon-breath"],[24,"screech"],[26,"bulldoze"],[30,"rock-slide"],[32,"sandstorm"],[35,"supersonic"],[40,"dragon-tail"],[44,"dig"],[48,"bug-buzz"],[48,"fissure"],[53,"crunch"],[58,"feint"],[62,"hyper-beam"],[66,"dragon-claw"],[71,"uproar"],[76,"earthquake"],[80,"dragon-rush"],[85,"boomburst"],[90,"outrage"],[95,"superpower"]],"l":0},"331":{"t":["grass"],"b":[50,85,40,85,40,35],"m":[[1,"poison-sting"],[1,"leer"],[6,"absorb"],[7,"growth"],[10,"leech-seed"],[13,"sand-attack"],[15,"trailblaze"],[19,"grassy-glide"],[22,"ingrain"],[24,"magical-leaf"],[29,"bullet-seed"],[30,"spikes"],[33,"poison-jab"],[37,"power-trip"],[42,"feint-attack"],[46,"cotton-spore"],[47,"seed-bomb"],[50,"sandstorm"],[51,"sucker-punch"],[54,"destiny-bond"],[55,"pin-missile"],[60,"energy-ball"],[65,"solar-beam"],[82,"leaf-storm"]],"l":0},"332":{"t":["grass","dark"],"b":[70,115,60,115,60,55],"m":[[1,"poison-sting"],[1,"leer"],[6,"absorb"],[7,"growth"],[10,"leech-seed"],[13,"sand-attack"],[15,"fling"],[19,"trailblaze"],[22,"ingrain"],[23,"grassy-glide"],[28,"thief"],[30,"spikes"],[32,"spiky-shield"],[33,"magical-leaf"],[37,"knock-off"],[41,"bullet-seed"],[46,"poison-jab"],[49,"cotton-spore"],[51,"lash-out"],[54,"sandstorm"],[54,"destiny-bond"],[55,"dark-pulse"],[59,"seed-bomb"],[64,"pin-missile"],[69,"energy-ball"],[73,"foul-play"],[78,"solar-beam"],[85,"leaf-storm"]],"l":0},"333":{"t":["normal","flying"],"b":[45,40,60,40,75,50],"m":[[1,"growl"],[1,"peck"],[5,"astonish"],[8,"mist"],[10,"disarming-voice"],[15,"fury-attack"],[19,"acrobatics"],[20,"natural-gift"],[23,"swift"],[24,"safeguard"],[26,"refresh"],[28,"aerial-ace"],[30,"mirror-move"],[32,"cotton-guard"],[33,"dragon-breath"],[37,"sing"],[41,"facade"],[44,"perish-song"],[46,"dual-wingbeat"],[51,"tera-blast"],[55,"take-down"],[60,"dragon-pulse"],[65,"moonblast"],[69,"fly"],[73,"hurricane"],[85,"brave-bird"]],"l":0},"334":{"t":["dragon","flying"],"b":[75,70,90,70,105,80],"m":[[1,"growl"],[1,"peck"],[5,"astonish"],[8,"mist"],[9,"disarming-voice"],[14,"fury-attack"],[19,"acrobatics"],[20,"natural-gift"],[23,"swift"],[24,"safeguard"],[26,"refresh"],[27,"aerial-ace"],[30,"dragon-dance"],[30,"mirror-move"],[32,"dragon-breath"],[32,"cotton-guard"],[37,"sing"],[41,"facade"],[46,"dual-wingbeat"],[50,"perish-song"],[51,"tera-blast"],[55,"take-down"],[59,"moonblast"],[64,"fly"],[69,"dragon-pulse"],[73,"hurricane"],[85,"outrage"],[90,"brave-bird"],[95,"draco-meteor"],[99,"sky-attack"]],"l":0},"335":{"t":["normal"],"b":[73,115,60,60,60,90],"m":[[1,"scratch"],[1,"leer"],[8,"fury-cutter"],[12,"pursuit"],[15,"hone-claws"],[16,"metal-claw"],[21,"aerial-ace"],[26,"slash"],[30,"revenge"],[33,"switcheroo"],[33,"embargo"],[35,"crush-claw"],[36,"detect"],[40,"strength"],[43,"taunt"],[44,"x-scissor"],[47,"swords-dance"],[48,"body-slam"],[53,"take-down"],[65,"close-combat"],[85,"double-edge"]],"l":0},"336":{"t":["poison"],"b":[73,100,60,100,60,65],"m":[[1,"wrap"],[1,"swagger"],[6,"bite"],[11,"lick"],[14,"screech"],[15,"poison-tail"],[20,"feint"],[24,"venom-drench"],[25,"glare"],[29,"venoshock"],[29,"gastro-acid"],[33,"night-slash"],[34,"haze"],[36,"swords-dance"],[38,"poison-jab"],[43,"crunch"],[44,"coil"],[46,"wring-out"],[47,"sludge-wave"],[65,"gunk-shot"],[85,"belch"]],"l":0},"337":{"t":["rock","psychic"],"b":[90,55,65,95,85,70],"m":[[1,"tackle"],[1,"harden"],[1,"moonlight"],[6,"rock-throw"],[10,"rock-polish"],[11,"confusion"],[15,"power-gem"],[17,"embargo"],[19,"moonblast"],[24,"hypnosis"],[25,"cosmic-power"],[29,"psyshock"],[33,"psychic"],[33,"heal-block"],[45,"magic-room"],[50,"future-sight"],[85,"explosion"]],"l":0},"338":{"t":["rock","psychic"],"b":[90,95,85,55,65,70],"m":[[1,"confusion"],[1,"harden"],[1,"morning-sun"],[5,"tackle"],[10,"rock-throw"],[10,"rock-polish"],[15,"hypnosis"],[17,"embargo"],[19,"rock-slide"],[23,"zen-headbutt"],[25,"cosmic-power"],[30,"rock-blast"],[33,"heal-block"],[45,"wonder-room"],[50,"stone-edge"],[70,"flare-blitz"],[85,"solar-beam"],[85,"explosion"]],"l":0},"339":{"t":["water","ground"],"b":[50,48,43,46,41,60],"m":[[1,"mud-slap"],[5,"water-gun"],[6,"rest"],[6,"snore"],[6,"mud-sport"],[6,"water-sport"],[12,"water-pulse"],[17,"mud-bomb"],[18,"amnesia"],[22,"magnitude"],[26,"aqua-tail"],[30,"stomping-tantrum"],[48,"fissure"],[50,"earthquake"],[65,"hydro-pump"],[85,"future-sight"]],"l":0},"340":{"t":["water","ground"],"b":[110,78,73,76,71,60],"m":[[1,"mud-slap"],[6,"water-gun"],[6,"rest"],[6,"snore"],[6,"mud-sport"],[6,"water-sport"],[12,"water-pulse"],[16,"mud-bomb"],[18,"amnesia"],[21,"magnitude"],[26,"aqua-tail"],[30,"stomping-tantrum"],[34,"zen-headbutt"],[50,"earthquake"],[56,"fissure"],[65,"hydro-pump"],[85,"future-sight"],[90,"thrash"]],"l":0},"341":{"t":["water"],"b":[43,80,65,50,35,35],"m":[[1,"water-gun"],[1,"harden"],[4,"leer"],[7,"vice-grip"],[8,"taunt"],[12,"bubble-beam"],[16,"knock-off"],[20,"double-hit"],[24,"protect"],[28,"night-slash"],[33,"waterfall"],[36,"swords-dance"],[40,"crunch"],[48,"endeavor"],[52,"guillotine"],[60,"crabhammer"]],"l":0},"342":{"t":["water","dark"],"b":[63,120,85,90,55,55],"m":[[1,"water-gun"],[1,"harden"],[4,"leer"],[5,"swift"],[8,"taunt"],[10,"vice-grip"],[15,"bubble-beam"],[19,"fling"],[24,"payback"],[24,"protect"],[29,"thief"],[33,"knock-off"],[37,"double-hit"],[40,"swords-dance"],[42,"night-slash"],[47,"lash-out"],[51,"waterfall"],[55,"crunch"],[58,"endeavor"],[64,"guillotine"],[65,"crabhammer"]],"l":0},"343":{"t":["ground","psychic"],"b":[40,40,55,40,70,55],"m":[[1,"harden"],[1,"mud-slap"],[5,"rapid-spin"],[10,"confusion"],[10,"heal-block"],[12,"power-trick"],[15,"rock-tomb"],[19,"sand-tomb"],[21,"imprison"],[23,"bulldoze"],[24,"cosmic-power"],[28,"psybeam"],[33,"extrasensory"],[36,"guard-split"],[36,"power-split"],[37,"earth-power"],[39,"sandstorm"],[45,"psychic"],[65,"earthquake"],[85,"self-destruct"],[85,"explosion"]],"l":0},"344":{"t":["ground","psychic"],"b":[60,70,105,70,120,75],"m":[[1,"harden"],[1,"mud-slap"],[5,"rapid-spin"],[9,"confusion"],[10,"heal-block"],[12,"power-trick"],[14,"rock-tomb"],[19,"sand-tomb"],[21,"imprison"],[23,"bulldoze"],[24,"cosmic-power"],[27,"psybeam"],[32,"extrasensory"],[37,"earth-power"],[38,"guard-split"],[38,"power-split"],[41,"hyper-beam"],[43,"sandstorm"],[45,"psychic"],[65,"earthquake"],[85,"self-destruct"],[85,"explosion"],[85,"future-sight"]],"l":0},"345":{"t":["rock","grass"],"b":[66,41,77,61,87,23],"m":[[1,"wrap"],[6,"astonish"],[10,"acid"],[12,"ingrain"],[14,"confuse-ray"],[19,"smack-down"],[24,"rock-tomb"],[28,"grass-knot"],[28,"amnesia"],[32,"ancient-power"],[32,"gastro-acid"],[37,"mega-drain"],[41,"stockpile"],[41,"spit-up"],[41,"swallow"],[42,"brine"],[46,"giga-drain"],[50,"energy-ball"],[52,"wring-out"],[64,"solar-beam"]],"l":0},"346":{"t":["rock","grass"],"b":[86,81,97,81,107,43],"m":[[1,"wrap"],[6,"astonish"],[11,"acid"],[12,"ingrain"],[15,"confuse-ray"],[19,"smack-down"],[24,"rock-tomb"],[28,"amnesia"],[29,"grass-knot"],[32,"gastro-acid"],[33,"mega-drain"],[37,"brine"],[42,"rock-slide"],[43,"stockpile"],[43,"spit-up"],[43,"swallow"],[47,"bullet-seed"],[51,"rock-blast"],[52,"wring-out"],[55,"seed-bomb"],[60,"energy-ball"],[65,"stone-edge"],[85,"solar-beam"]],"l":0},"347":{"t":["rock","bug"],"b":[45,95,50,40,50,75],"m":[[1,"harden"],[1,"fury-cutter"],[4,"mud-sport"],[5,"scratch"],[10,"water-gun"],[15,"smack-down"],[19,"metal-claw"],[23,"rock-tomb"],[28,"bug-bite"],[33,"brine"],[37,"slash"],[41,"rock-slide"],[41,"protect"],[46,"crush-claw"],[50,"rock-blast"],[54,"x-scissor"]],"l":0},"348":{"t":["rock","bug"],"b":[75,125,100,70,80,45],"m":[[1,"harden"],[1,"fury-cutter"],[4,"mud-sport"],[5,"scratch"],[9,"water-gun"],[14,"smack-down"],[19,"metal-claw"],[23,"rock-tomb"],[27,"bug-bite"],[32,"brine"],[36,"slash"],[40,"rock-slide"],[43,"protect"],[45,"crush-claw"],[50,"rock-blast"],[54,"x-scissor"],[65,"stone-edge"]],"l":0},"349":{"t":["water"],"b":[20,15,20,10,55,80],"m":[[1,"splash"],[15,"whirlpool"],[20,"chilling-water"],[24,"tackle"],[28,"water-pulse"],[33,"brine"],[37,"flail"],[41,"waterfall"]],"l":0},"350":{"t":["water"],"b":[95,60,79,100,125,81],"m":[[1,"splash"],[4,"disarming-voice"],[4,"water-sport"],[7,"refresh"],[9,"wrap"],[12,"aqua-ring"],[13,"twister"],[16,"attract"],[17,"tackle"],[20,"life-dew"],[21,"captivate"],[22,"whirlpool"],[27,"chilling-water"],[28,"recover"],[31,"water-pulse"],[35,"brine"],[36,"safeguard"],[40,"flail"],[44,"rain-dance"],[45,"scald"],[48,"coil"],[49,"surf"],[60,"hydro-pump"]],"l":0},"351":{"t":["normal"],"b":[70,70,70,70,70,70],"m":[[1,"tackle"],[10,"ember"],[15,"water-gun"],[19,"powder-snow"],[20,"rain-dance"],[20,"sunny-day"],[20,"hail"],[23,"headbutt"],[35,"hydro-pump"],[55,"blizzard"],[65,"fire-blast"],[69,"hurricane"]],"l":0},"352":{"t":["normal"],"b":[60,90,70,60,120,40],"m":[[1,"tail-whip"],[1,"lick"],[5,"scratch"],[10,"thief"],[15,"shadow-sneak"],[16,"disable"],[19,"fury-swipes"],[23,"psybeam"],[28,"ancient-power"],[30,"detect"],[30,"camouflage"],[33,"slash"],[37,"strength"],[38,"screech"],[41,"shadow-claw"],[42,"substitute"],[46,"sucker-punch"],[51,"foul-play"],[85,"synchronoise"]],"l":0},"353":{"t":["ghost"],"b":[44,75,35,63,33,45],"m":[[1,"astonish"],[4,"screech"],[5,"knock-off"],[9,"night-shade"],[10,"spite"],[16,"will-o-wisp"],[19,"pain-split"],[21,"shadow-sneak"],[25,"hex"],[26,"curse"],[30,"shadow-ball"],[34,"role-play"],[34,"embargo"],[38,"sucker-punch"],[42,"trick"],[42,"snatch"],[46,"grudge"],[48,"phantom-force"],[65,"poltergeist"]],"l":0},"354":{"t":["ghost"],"b":[64,115,65,83,63,65],"m":[[1,"astonish"],[4,"screech"],[7,"night-shade"],[10,"spite"],[16,"will-o-wisp"],[19,"pain-split"],[20,"shadow-sneak"],[25,"hex"],[26,"curse"],[30,"shadow-ball"],[34,"shadow-claw"],[34,"role-play"],[34,"embargo"],[38,"knock-off"],[42,"snatch"],[43,"sucker-punch"],[46,"trick"],[46,"grudge"],[53,"phantom-force"],[65,"poltergeist"]],"l":0},"355":{"t":["ghost"],"b":[20,40,90,30,90,25],"m":[[1,"leer"],[1,"astonish"],[4,"disable"],[8,"shadow-sneak"],[13,"confuse-ray"],[14,"foresight"],[17,"night-shade"],[21,"payback"],[26,"will-o-wisp"],[28,"mean-look"],[32,"hex"],[36,"curse"],[40,"shadow-ball"],[45,"phantom-force"],[65,"poltergeist"],[85,"future-sight"]],"l":0},"356":{"t":["ghost"],"b":[40,70,130,60,130,25],"m":[[1,"leer"],[1,"astonish"],[4,"disable"],[8,"shadow-sneak"],[13,"confuse-ray"],[14,"foresight"],[17,"night-shade"],[21,"payback"],[26,"will-o-wisp"],[28,"mean-look"],[32,"hex"],[36,"curse"],[37,"shadow-punch"],[42,"shadow-ball"],[47,"phantom-force"],[65,"poltergeist"],[85,"future-sight"]],"l":0},"357":{"t":["grass","flying"],"b":[99,68,83,72,87,51],"m":[[1,"gust"],[1,"leer"],[1,"growth"],[5,"razor-leaf"],[6,"sweet-scent"],[10,"stomp"],[15,"air-cutter"],[19,"magical-leaf"],[21,"whirlwind"],[30,"wide-guard"],[30,"dragon-dance"],[30,"natural-gift"],[30,"dual-wingbeat"],[41,"body-slam"],[46,"fly"],[46,"bestow"],[50,"synthesis"],[65,"hurricane"],[85,"outrage"],[90,"solar-beam"],[95,"leaf-storm"]],"l":0},"358":{"t":["psychic"],"b":[75,50,80,95,90,65],"m":[[1,"wrap"],[1,"growl"],[1,"healing-wish"],[5,"astonish"],[9,"confusion"],[13,"yawn"],[15,"psybeam"],[16,"light-screen"],[19,"entrainment"],[20,"take-down"],[24,"extrasensory"],[27,"heal-bell"],[32,"uproar"],[37,"safeguard"],[45,"psychic"],[47,"heal-pulse"],[65,"future-sight"],[85,"synchronoise"],[85,"last-resort"]],"l":0},"359":{"t":["dark"],"b":[65,130,60,75,60,75],"m":[[1,"leer"],[1,"quick-attack"],[5,"double-team"],[10,"knock-off"],[15,"detect"],[20,"taunt"],[25,"slash"],[30,"night-slash"],[35,"throat-chop"],[35,"focus-energy"],[40,"psycho-cut"],[41,"me-first"],[45,"swords-dance"],[45,"foul-play"],[55,"perish-song"]],"l":0},"360":{"t":["psychic"],"b":[95,23,48,23,48,23],"m":[[1,"counter"],[1,"amnesia"],[1,"splash"],[1,"destiny-bond"],[1,"charm"],[1,"safeguard"],[1,"encore"],[1,"mirror-coat"],[1,"confusion"]],"l":0},"361":{"t":["ice"],"b":[50,50,50,50,50,50],"m":[[1,"astonish"],[5,"powder-snow"],[5,"leer"],[10,"headbutt"],[10,"double-team"],[15,"avalanche"],[20,"protect"],[30,"icicle-spear"],[34,"ice-spinner"],[39,"ice-beam"],[43,"bite"],[45,"snowscape"],[45,"hail"],[55,"crunch"],[65,"blizzard"]],"l":0},"362":{"t":["ice"],"b":[80,80,80,80,80,80],"m":[[1,"astonish"],[5,"powder-snow"],[5,"leer"],[9,"headbutt"],[10,"double-team"],[15,"avalanche"],[20,"protect"],[23,"freeze-dry"],[30,"icicle-spear"],[35,"ice-spinner"],[40,"ice-beam"],[44,"bite"],[45,"hail"],[47,"snowscape"],[55,"crunch"],[61,"sheer-cold"],[68,"blizzard"]],"l":0},"363":{"t":["ice","water"],"b":[70,40,50,55,50,25],"m":[[1,"defense-curl"],[1,"rollout"],[4,"growl"],[8,"water-gun"],[12,"powder-snow"],[16,"rest"],[17,"icy-wind"],[20,"snore"],[22,"water-pulse"],[26,"frost-breath"],[30,"brine"],[33,"encore"],[35,"aurora-beam"],[40,"body-slam"],[44,"surf"],[48,"hail"],[52,"sheer-cold"],[60,"blizzard"]],"l":0},"364":{"t":["ice","water"],"b":[90,60,70,75,70,45],"m":[[1,"defense-curl"],[1,"rollout"],[4,"growl"],[8,"water-gun"],[12,"powder-snow"],[16,"rest"],[16,"icy-wind"],[20,"snore"],[21,"water-pulse"],[26,"frost-breath"],[30,"brine"],[32,"swagger"],[34,"aurora-beam"],[35,"encore"],[40,"body-slam"],[46,"surf"],[58,"hail"],[64,"sheer-cold"],[65,"blizzard"]],"l":0},"365":{"t":["ice","water"],"b":[110,80,90,95,90,65],"m":[[1,"defense-curl"],[1,"rollout"],[4,"growl"],[8,"water-gun"],[13,"powder-snow"],[16,"rest"],[17,"ice-fang"],[20,"snore"],[21,"icy-wind"],[26,"water-pulse"],[31,"frost-breath"],[32,"swagger"],[35,"brine"],[35,"encore"],[39,"aurora-beam"],[44,"icicle-spear"],[49,"waterfall"],[53,"body-slam"],[57,"surf"],[64,"hail"],[65,"blizzard"],[69,"hydro-pump"],[72,"sheer-cold"]],"l":0},"366":{"t":["water"],"b":[35,64,85,74,55,32],"m":[[1,"whirlpool"],[1,"iron-defense"],[5,"water-gun"],[15,"water-pulse"],[20,"brine"],[30,"waterfall"],[34,"scald"],[45,"surf"],[50,"shell-smash"]],"l":0},"367":{"t":["water"],"b":[55,104,105,94,75,52],"m":[[1,"whirlpool"],[1,"iron-defense"],[5,"screech"],[5,"water-gun"],[9,"bite"],[9,"scary-face"],[11,"rain-dance"],[14,"water-pulse"],[19,"ice-fang"],[23,"brine"],[27,"sucker-punch"],[29,"baton-pass"],[32,"dive"],[36,"crunch"],[40,"aqua-tail"],[45,"coil"],[50,"shell-smash"],[59,"hydro-pump"]],"l":0},"368":{"t":["water"],"b":[55,84,105,114,75,52],"m":[[1,"whirlpool"],[1,"iron-defense"],[5,"rain-dance"],[5,"water-sport"],[6,"water-gun"],[9,"agility"],[10,"confusion"],[14,"draining-kiss"],[16,"amnesia"],[19,"water-pulse"],[19,"aqua-ring"],[23,"safeguard"],[23,"captivate"],[23,"brine"],[29,"baton-pass"],[30,"scald"],[35,"psychic"],[45,"coil"],[45,"surf"],[50,"shell-smash"],[65,"hydro-pump"]],"l":0},"369":{"t":["water","rock"],"b":[100,90,130,45,65,55],"m":[[1,"tackle"],[1,"harden"],[1,"mud-sport"],[6,"water-gun"],[10,"ancient-power"],[15,"yawn"],[15,"water-pulse"],[20,"brine"],[25,"rock-tomb"],[29,"dive"],[33,"take-down"],[35,"rest"],[38,"rock-slide"],[43,"rock-blast"],[47,"aqua-tail"],[51,"flail"],[60,"double-edge"],[80,"head-smash"]],"l":0},"370":{"t":["water"],"b":[43,30,55,40,65,97],"m":[[1,"tackle"],[1,"charm"],[6,"water-gun"],[7,"agility"],[13,"wish"],[13,"lucky-chant"],[13,"tearful-look"],[15,"flip-turn"],[19,"water-pulse"],[20,"attract"],[23,"heart-stamp"],[28,"draining-kiss"],[33,"brine"],[37,"flail"],[37,"baby-doll-eyes"],[37,"captivate"],[40,"aqua-ring"],[41,"scald"],[42,"soak"],[46,"sweet-kiss"],[49,"safeguard"],[51,"take-down"],[55,"surf"],[65,"hydro-pump"]],"l":0},"371":{"t":["dragon"],"b":[45,75,60,40,30,50],"m":[[1,"leer"],[1,"rage"],[5,"ember"],[10,"bite"],[15,"dragon-breath"],[19,"dragon-tail"],[20,"scary-face"],[23,"headbutt"],[28,"crunch"],[33,"dragon-claw"],[37,"zen-headbutt"],[40,"focus-energy"],[45,"flamethrower"],[65,"outrage"],[85,"double-edge"]],"l":0},"372":{"t":["dragon"],"b":[65,95,100,60,50,50],"m":[[1,"leer"],[1,"rage"],[5,"ember"],[9,"bite"],[14,"dragon-breath"],[19,"dragon-tail"],[20,"scary-face"],[23,"headbutt"],[27,"crunch"],[30,"protect"],[33,"dragon-claw"],[39,"zen-headbutt"],[46,"focus-energy"],[53,"flamethrower"],[73,"outrage"],[85,"double-edge"]],"l":0},"373":{"t":["dragon","flying"],"b":[95,135,80,110,80,100],"m":[[1,"leer"],[1,"rage"],[6,"ember"],[10,"bite"],[14,"dragon-breath"],[19,"dragon-tail"],[20,"scary-face"],[24,"headbutt"],[28,"crunch"],[30,"protect"],[33,"dragon-claw"],[39,"zen-headbutt"],[46,"focus-energy"],[50,"fly"],[55,"flamethrower"],[65,"thunder-fang"],[75,"outrage"],[85,"double-edge"]],"l":0},"374":{"t":["steel","psychic"],"b":[40,55,80,35,60,30],"m":[[1,"tackle"],[6,"take-down"],[21,"zen-headbutt"],[30,"iron-head"]],"l":0},"375":{"t":["steel","psychic"],"b":[60,75,100,55,80,50],"m":[[1,"confusion"],[5,"tackle"],[10,"zen-headbutt"],[12,"magnet-rise"],[14,"metal-claw"],[18,"gyro-ball"],[23,"flash-cannon"],[28,"pursuit"],[29,"miracle-eye"],[32,"take-down"],[36,"iron-head"],[42,"scary-face"],[50,"meteor-mash"],[58,"iron-defense"],[66,"agility"],[70,"hyper-beam"],[85,"future-sight"]],"l":0},"376":{"t":["steel","psychic"],"b":[80,135,130,95,90,70],"m":[[1,"confusion"],[5,"tackle"],[10,"zen-headbutt"],[12,"magnet-rise"],[15,"metal-claw"],[19,"gyro-ball"],[23,"flash-cannon"],[28,"pursuit"],[29,"miracle-eye"],[33,"take-down"],[37,"iron-head"],[42,"scary-face"],[45,"psychic-fangs"],[52,"meteor-mash"],[62,"iron-defense"],[65,"hammer-arm"],[72,"agility"],[82,"hyper-beam"]],"l":0},"377":{"t":["rock"],"b":[80,100,200,50,100,50],"m":[[1,"charge-beam"],[5,"rock-throw"],[9,"bulldoze"],[15,"rock-tomb"],[20,"stomp"],[24,"rock-slide"],[30,"curse"],[30,"rock-blast"],[36,"iron-defense"],[50,"hammer-arm"],[60,"lock-on"],[65,"stone-edge"],[72,"hyper-beam"],[85,"zap-cannon"],[85,"explosion"],[90,"superpower"]],"l":1},"378":{"t":["ice"],"b":[80,50,100,100,200,50],"m":[[1,"charge-beam"],[6,"icy-wind"],[10,"bulldoze"],[14,"ancient-power"],[19,"frost-breath"],[24,"stomp"],[28,"ice-beam"],[30,"curse"],[36,"amnesia"],[44,"hammer-arm"],[60,"lock-on"],[64,"blizzard"],[72,"hyper-beam"],[85,"superpower"],[85,"explosion"],[89,"zap-cannon"]],"l":1},"379":{"t":["steel"],"b":[80,75,150,75,150,50],"m":[[1,"metal-claw"],[6,"charge-beam"],[11,"bulldoze"],[15,"ancient-power"],[19,"stomp"],[24,"flash-cannon"],[29,"iron-head"],[30,"curse"],[36,"amnesia"],[36,"iron-defense"],[44,"heavy-slam"],[60,"lock-on"],[64,"hammer-arm"],[72,"hyper-beam"],[85,"superpower"],[85,"explosion"],[89,"zap-cannon"]],"l":1},"380":{"t":["dragon","psychic"],"b":[80,80,90,110,130,110],"m":[[1,"charm"],[1,"stored-power"],[1,"safeguard"],[4,"water-sport"],[5,"psywave"],[5,"helping-hand"],[10,"recover"],[13,"refresh"],[15,"breaking-swipe"],[20,"confusion"],[20,"tailwind"],[25,"dragon-breath"],[30,"wish"],[30,"psycho-cut"],[35,"psyshock"],[40,"mist-ball"],[45,"dragon-pulse"],[50,"heal-pulse"],[55,"reflect-type"],[65,"guard-split"],[65,"outrage"],[70,"healing-wish"],[75,"psycho-shift"],[85,"future-sight"],[89,"draco-meteor"]],"l":1},"381":{"t":["dragon","psychic"],"b":[80,90,80,130,110,110],"m":[[1,"dragon-dance"],[1,"stored-power"],[1,"safeguard"],[1,"heal-block"],[4,"protect"],[5,"psywave"],[5,"helping-hand"],[10,"recover"],[13,"refresh"],[15,"breaking-swipe"],[20,"confusion"],[20,"tailwind"],[25,"dragon-breath"],[30,"ally-switch"],[30,"psychic-noise"],[35,"psyshock"],[36,"telekinesis"],[40,"luster-purge"],[45,"dragon-pulse"],[50,"heal-pulse"],[55,"simple-beam"],[65,"power-split"],[65,"future-sight"],[70,"memento"],[75,"psycho-shift"],[85,"draco-meteor"]],"l":1},"382":{"t":["water"],"b":[100,100,90,150,140,90],"m":[[1,"body-slam"],[1,"scary-face"],[6,"ancient-power"],[10,"water-pulse"],[18,"calm-mind"],[21,"muddy-water"],[36,"ice-beam"],[45,"sheer-cold"],[50,"rest"],[54,"aqua-ring"],[56,"origin-pulse"],[76,"double-edge"],[90,"water-spout"]],"l":1},"383":{"t":["ground"],"b":[100,150,140,100,90,90],"m":[[1,"scary-face"],[1,"mud-shot"],[6,"ancient-power"],[10,"lava-plume"],[14,"earth-power"],[18,"bulk-up"],[20,"slash"],[40,"earthquake"],[45,"fissure"],[54,"rest"],[60,"hammer-arm"],[72,"fire-blast"],[85,"solar-beam"],[90,"precipice-blades"],[94,"eruption"]],"l":1},"384":{"t":["dragon","flying"],"b":[105,150,90,150,90,95],"m":[[1,"scary-face"],[1,"twister"],[6,"ancient-power"],[11,"air-slash"],[15,"crunch"],[18,"dragon-dance"],[19,"dragon-tail"],[24,"dragon-claw"],[29,"extreme-speed"],[36,"dragon-pulse"],[45,"hyper-voice"],[54,"rest"],[63,"fly"],[72,"hurricane"],[85,"dragon-ascent"],[89,"outrage"],[94,"draco-meteor"],[99,"hyper-beam"]],"l":1},"385":{"t":["steel","psychic"],"b":[100,100,100,100,100,100],"m":[[1,"confusion"],[1,"wish"],[7,"swift"],[14,"helping-hand"],[15,"psybeam"],[21,"life-dew"],[25,"refresh"],[28,"zen-headbutt"],[30,"lucky-chant"],[32,"flash-cannon"],[35,"gravity"],[42,"psychic"],[49,"meteor-mash"],[56,"healing-wish"],[63,"rest"],[69,"future-sight"],[84,"cosmic-power"],[85,"double-edge"],[91,"last-resort"],[98,"doom-desire"]],"l":1},"386":{"t":["psychic"],"b":[50,150,50,150,50,150],"m":[[1,"wrap"],[1,"leer"],[7,"night-shade"],[13,"teleport"],[15,"stored-power"],[20,"psybeam"],[25,"knock-off"],[29,"psyshock"],[33,"psychic"],[37,"gravity"],[37,"snatch"],[43,"skill-swap"],[43,"psycho-shift"],[51,"hyper-beam"],[55,"cosmic-power"],[61,"recover"],[71,"psycho-boost"]],"l":1},"387":{"t":["grass"],"b":[55,68,64,45,55,31],"m":[[1,"tackle"],[5,"withdraw"],[6,"leafage"],[10,"growth"],[13,"razor-leaf"],[17,"curse"],[21,"bite"],[29,"leech-seed"],[30,"bullet-seed"],[33,"synthesis"],[35,"seed-bomb"],[39,"crunch"],[57,"leaf-storm"]],"l":0},"388":{"t":["grass"],"b":[75,89,85,55,65,36],"m":[[1,"tackle"],[5,"withdraw"],[6,"leafage"],[10,"growth"],[13,"razor-leaf"],[17,"curse"],[22,"bite"],[30,"bullet-seed"],[32,"leech-seed"],[35,"seed-bomb"],[37,"synthesis"],[42,"crunch"],[62,"leaf-storm"]],"l":0},"389":{"t":["grass","ground"],"b":[95,109,105,75,85,56],"m":[[1,"tackle"],[5,"withdraw"],[6,"leafage"],[10,"growth"],[13,"razor-leaf"],[17,"curse"],[22,"bite"],[30,"bullet-seed"],[33,"leech-seed"],[35,"seed-bomb"],[39,"synthesis"],[45,"crunch"],[65,"earthquake"],[70,"leaf-storm"],[75,"wood-hammer"],[90,"headlong-rush"]],"l":0},"390":{"t":["fire"],"b":[44,58,44,58,44,61],"m":[[1,"scratch"],[1,"leer"],[7,"ember"],[9,"taunt"],[12,"power-up-punch"],[17,"flame-charge"],[21,"fury-swipes"],[23,"nasty-plot"],[25,"incinerate"],[25,"torment"],[30,"burning-jealousy"],[35,"fire-punch"],[39,"fire-pledge"],[41,"slack-off"],[43,"facade"],[48,"acrobatics"],[53,"heat-wave"],[65,"fire-blast"],[85,"flare-blitz"],[90,"overheat"]],"l":0},"391":{"t":["fire","fighting"],"b":[64,78,52,78,52,81],"m":[[1,"scratch"],[1,"leer"],[7,"ember"],[9,"taunt"],[12,"power-up-punch"],[17,"mach-punch"],[22,"flame-charge"],[23,"nasty-plot"],[26,"low-kick"],[29,"torment"],[30,"incinerate"],[35,"low-sweep"],[40,"fury-swipes"],[44,"burning-jealousy"],[48,"brick-break"],[49,"slack-off"],[53,"fire-punch"],[58,"fire-pledge"],[62,"facade"],[67,"heat-wave"],[72,"acrobatics"],[76,"fire-blast"],[85,"close-combat"],[90,"flare-blitz"],[95,"overheat"]],"l":0},"392":{"t":["fire","fighting"],"b":[76,104,71,104,71,108],"m":[[1,"scratch"],[1,"leer"],[7,"ember"],[9,"taunt"],[12,"power-up-punch"],[16,"mach-punch"],[21,"flame-charge"],[23,"nasty-plot"],[26,"low-kick"],[29,"torment"],[29,"punishment"],[30,"incinerate"],[34,"low-sweep"],[39,"fury-swipes"],[44,"u-turn"],[48,"burning-jealousy"],[49,"slack-off"],[53,"brick-break"],[58,"calm-mind"],[58,"fire-punch"],[62,"fire-pledge"],[66,"facade"],[71,"heat-wave"],[76,"acrobatics"],[80,"fire-blast"],[85,"close-combat"],[90,"flare-blitz"],[95,"raging-fury"],[99,"overheat"]],"l":0},"393":{"t":["water"],"b":[53,51,53,61,56,40],"m":[[1,"pound"],[4,"growl"],[8,"water-gun"],[11,"charm"],[11,"water-sport"],[15,"peck"],[19,"chilling-water"],[22,"swagger"],[22,"bide"],[23,"water-pulse"],[28,"bubble-beam"],[33,"fury-attack"],[36,"mist"],[37,"waterfall"],[42,"scald"],[47,"drill-peck"],[59,"hydro-pump"]],"l":0},"394":{"t":["water"],"b":[64,66,68,81,76,50],"m":[[1,"pound"],[4,"growl"],[8,"water-gun"],[11,"charm"],[11,"water-sport"],[15,"peck"],[20,"chilling-water"],[22,"bide"],[24,"swagger"],[24,"water-pulse"],[29,"metal-claw"],[34,"bubble-beam"],[38,"fury-attack"],[42,"mist"],[42,"waterfall"],[47,"scald"],[52,"drill-peck"],[65,"hydro-pump"]],"l":0},"395":{"t":["water","steel"],"b":[84,86,88,111,101,60],"m":[[1,"pound"],[4,"growl"],[5,"aqua-jet"],[10,"water-gun"],[11,"swords-dance"],[11,"charm"],[11,"water-sport"],[15,"peck"],[19,"chilling-water"],[22,"bide"],[23,"water-pulse"],[24,"swagger"],[28,"bubble-beam"],[33,"metal-claw"],[37,"fury-attack"],[41,"steel-wing"],[46,"flash-cannon"],[46,"mist"],[51,"scald"],[55,"drill-peck"],[65,"hydro-pump"]],"l":0},"396":{"t":["normal","flying"],"b":[40,55,30,30,30,60],"m":[[1,"tackle"],[1,"growl"],[9,"wing-attack"],[13,"double-team"],[17,"endeavor"],[21,"whirlwind"],[29,"take-down"],[33,"agility"],[34,"dual-wingbeat"],[41,"final-gambit"],[50,"brave-bird"],[70,"double-edge"]],"l":0},"397":{"t":["normal","flying"],"b":[55,75,50,40,40,80],"m":[[1,"tackle"],[1,"growl"],[9,"wing-attack"],[13,"double-team"],[18,"endeavor"],[23,"whirlwind"],[29,"dual-wingbeat"],[33,"take-down"],[38,"agility"],[48,"final-gambit"],[53,"brave-bird"],[73,"double-edge"]],"l":0},"398":{"t":["normal","flying"],"b":[85,120,70,50,60,100],"m":[[1,"tackle"],[1,"growl"],[9,"wing-attack"],[13,"double-team"],[18,"endeavor"],[23,"whirlwind"],[29,"dual-wingbeat"],[33,"take-down"],[41,"agility"],[53,"close-combat"],[57,"final-gambit"],[73,"brave-bird"],[85,"double-edge"]],"l":0},"399":{"t":["normal"],"b":[59,45,40,35,40,31],"m":[[1,"tackle"],[1,"growl"],[5,"defense-curl"],[9,"rollout"],[14,"headbutt"],[17,"taunt"],[19,"hyper-fang"],[21,"yawn"],[25,"crunch"],[29,"take-down"],[34,"super-fang"],[37,"swords-dance"],[41,"amnesia"],[49,"curse"],[53,"superpower"],[101,"become-god"]],"l":0},"400":{"t":["normal","water"],"b":[79,85,60,55,60,71],"m":[[1,"tackle"],[1,"growl"],[5,"defense-curl"],[9,"rollout"],[13,"water-gun"],[18,"headbutt"],[18,"taunt"],[23,"water-pulse"],[23,"yawn"],[27,"hyper-fang"],[32,"crunch"],[37,"waterfall"],[41,"take-down"],[43,"swords-dance"],[45,"super-fang"],[48,"amnesia"],[58,"superpower"],[58,"curse"]],"l":0},"401":{"t":["bug"],"b":[37,25,41,25,41,25],"m":[[1,"tackle"],[1,"growl"],[1,"bide"],[6,"struggle-bug"],[16,"bug-bite"],[30,"skitter-smack"],[35,"lunge"]],"l":0},"402":{"t":["bug"],"b":[77,85,51,55,51,65],"m":[[1,"tackle"],[1,"growl"],[1,"bide"],[6,"struggle-bug"],[10,"fury-cutter"],[14,"absorb"],[19,"leech-life"],[22,"focus-energy"],[24,"sing"],[28,"slash"],[34,"screech"],[38,"taunt"],[42,"night-slash"],[44,"sticky-web"],[50,"perish-song"]],"l":0},"403":{"t":["electric"],"b":[45,65,34,40,34,45],"m":[[1,"tackle"],[1,"leer"],[6,"thunder-shock"],[8,"charge"],[11,"baby-doll-eyes"],[12,"bite"],[16,"charge-beam"],[20,"electroweb"],[20,"roar"],[25,"shock-wave"],[28,"scary-face"],[30,"thunder-fang"],[34,"thunder-wave"],[38,"crunch"],[44,"swagger"],[48,"wild-charge"]],"l":0},"404":{"t":["electric"],"b":[60,85,49,60,49,60],"m":[[1,"tackle"],[1,"leer"],[5,"thunder-shock"],[8,"charge"],[11,"baby-doll-eyes"],[12,"bite"],[17,"charge-beam"],[21,"electroweb"],[24,"roar"],[25,"shock-wave"],[30,"thunder-fang"],[35,"crunch"],[36,"scary-face"],[42,"thunder-wave"],[55,"wild-charge"],[60,"swagger"]],"l":0},"405":{"t":["electric"],"b":[80,120,79,95,79,70],"m":[[1,"tackle"],[1,"leer"],[5,"thunder-shock"],[8,"charge"],[11,"baby-doll-eyes"],[12,"bite"],[17,"charge-beam"],[22,"electroweb"],[24,"roar"],[26,"shock-wave"],[30,"thunder-fang"],[35,"thunderbolt"],[40,"scary-face"],[48,"thunder-wave"],[55,"crunch"],[65,"supercell-slam"],[67,"electric-terrain"],[72,"swagger"]],"l":0},"406":{"t":["grass","poison"],"b":[40,30,35,50,70,55],"m":[[1,"absorb"],[1,"growth"],[1,"worry-seed"],[6,"stun-spore"],[7,"water-sport"],[13,"mega-drain"],[17,"grass-knot"],[22,"venoshock"],[30,"giga-drain"],[45,"sludge-bomb"],[49,"energy-ball"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"407":{"t":["grass","poison"],"b":[60,70,65,125,105,90],"m":[[1,"absorb"],[1,"growth"],[1,"worry-seed"],[6,"stun-spore"],[7,"water-sport"],[10,"leech-seed"],[11,"mega-drain"],[15,"poison-sting"],[19,"magical-leaf"],[20,"toxic-spikes"],[22,"grass-whistle"],[24,"grass-knot"],[25,"sweet-scent"],[28,"venoshock"],[32,"giga-drain"],[35,"synthesis"],[40,"toxic"],[45,"sludge-bomb"],[49,"energy-ball"],[50,"aromatherapy"],[55,"ingrain"],[65,"petal-dance"],[85,"leaf-storm"]],"l":0},"408":{"t":["rock"],"b":[67,125,40,30,30,58],"m":[[1,"headbutt"],[1,"leer"],[6,"focus-energy"],[10,"rock-smash"],[10,"rock-polish"],[15,"pursuit"],[19,"smack-down"],[19,"scary-face"],[23,"rock-tomb"],[28,"take-down"],[28,"swords-dance"],[33,"assurance"],[37,"rock-slide"],[41,"rock-blast"],[42,"screech"],[46,"zen-headbutt"],[57,"head-smash"]],"l":0},"409":{"t":["rock"],"b":[97,165,60,65,50,58],"m":[[1,"headbutt"],[1,"leer"],[6,"focus-energy"],[10,"rock-smash"],[10,"rock-polish"],[15,"pursuit"],[19,"scary-face"],[20,"smack-down"],[24,"rock-tomb"],[28,"take-down"],[28,"swords-dance"],[30,"endeavor"],[33,"assurance"],[38,"rock-slide"],[42,"rock-blast"],[46,"zen-headbutt"],[51,"screech"],[63,"head-smash"]],"l":0},"410":{"t":["rock","steel"],"b":[30,42,118,42,88,30],"m":[[1,"tackle"],[1,"protect"],[6,"taunt"],[10,"metal-sound"],[15,"smack-down"],[19,"rock-tomb"],[19,"iron-defense"],[24,"take-down"],[24,"swagger"],[30,"rock-slide"],[33,"endure"],[34,"rock-blast"],[37,"metal-burst"],[38,"power-gem"],[43,"flash-cannon"],[48,"heavy-slam"],[65,"iron-tail"],[69,"stone-edge"]],"l":0},"411":{"t":["rock","steel"],"b":[60,52,168,47,138,30],"m":[[1,"tackle"],[1,"protect"],[6,"taunt"],[10,"metal-sound"],[15,"smack-down"],[19,"iron-defense"],[19,"rock-tomb"],[23,"take-down"],[24,"swagger"],[30,"block"],[30,"power-gem"],[35,"flash-cannon"],[36,"endure"],[39,"rock-slide"],[43,"metal-burst"],[43,"rock-blast"],[50,"iron-head"],[58,"heavy-slam"],[65,"iron-tail"],[69,"stone-edge"],[85,"meteor-beam"]],"l":0},"412":{"t":["bug"],"b":[40,29,45,29,45,36],"m":[[1,"protect"],[10,"tackle"],[15,"bug-bite"],[20,"string-shot"],[20,"hidden-power"]],"l":0},"413":{"t":["bug","grass"],"b":[60,59,85,79,105,36],"m":[[1,"protect"],[10,"tackle"],[15,"bug-bite"],[20,"quiver-dance"],[20,"struggle-bug"],[20,"string-shot"],[25,"grass-knot"],[29,"growth"],[29,"hidden-power"],[33,"confusion"],[35,"captivate"],[38,"razor-leaf"],[41,"attract"],[42,"giga-drain"],[46,"psybeam"],[51,"flail"],[56,"psychic"],[60,"energy-ball"],[64,"bug-buzz"],[70,"leaf-storm"]],"l":0},"414":{"t":["bug","flying"],"b":[70,94,50,94,50,66],"m":[[1,"protect"],[10,"tackle"],[15,"acrobatics"],[19,"aerial-ace"],[20,"quiver-dance"],[20,"string-shot"],[24,"bug-bite"],[28,"hidden-power"],[32,"confusion"],[35,"roost"],[35,"camouflage"],[37,"poison-powder"],[42,"u-turn"],[46,"psybeam"],[50,"air-slash"],[55,"psychic"],[60,"lunge"],[64,"bug-buzz"]],"l":0},"415":{"t":["bug","flying"],"b":[30,30,42,30,42,70],"m":[[1,"gust"],[1,"sweet-scent"],[5,"struggle-bug"],[9,"bug-bite"],[21,"bug-buzz"]],"l":0},"416":{"t":["bug","flying"],"b":[70,80,102,80,102,40],"m":[[1,"gust"],[1,"sweet-scent"],[6,"struggle-bug"],[8,"aromatic-mist"],[10,"bug-bite"],[14,"poison-sting"],[19,"confuse-ray"],[20,"swagger"],[24,"pursuit"],[24,"roost"],[24,"aromatherapy"],[28,"acrobatics"],[29,"heal-order"],[32,"aerial-ace"],[37,"fury-swipes"],[40,"defend-order"],[41,"captivate"],[42,"slash"],[44,"destiny-bond"],[46,"air-slash"],[50,"bug-buzz"],[55,"dual-wingbeat"],[60,"power-gem"],[64,"toxic"],[68,"attack-order"],[73,"hurricane"]],"l":0},"417":{"t":["electric"],"b":[60,45,70,45,90,95],"m":[[1,"growl"],[1,"thunder-shock"],[1,"bide"],[1,"baby-doll-eyes"],[6,"quick-attack"],[9,"charm"],[13,"spark"],[17,"endure"],[21,"swift"],[25,"electro-ball"],[30,"sweet-kiss"],[35,"volt-switch"],[39,"thunder-punch"],[43,"thunder-wave"],[48,"super-fang"],[53,"discharge"],[57,"thunderbolt"],[61,"hyper-fang"],[66,"thunder"],[85,"last-resort"]],"l":0},"418":{"t":["water"],"b":[55,65,35,60,30,85],"m":[[1,"tackle"],[4,"growl"],[7,"soak"],[7,"tail-whip"],[7,"water-sport"],[15,"water-gun"],[20,"chilling-water"],[25,"water-pulse"],[29,"flip-turn"],[33,"bite"],[38,"swift"],[41,"agility"],[43,"double-hit"],[47,"waterfall"],[51,"razor-wind"],[56,"liquidation"],[60,"aqua-tail"],[64,"hydro-pump"],[78,"wave-crash"]],"l":0},"419":{"t":["water"],"b":[85,105,55,85,50,115],"m":[[1,"tackle"],[4,"growl"],[7,"soak"],[7,"tail-whip"],[7,"water-sport"],[15,"water-gun"],[19,"chilling-water"],[24,"water-pulse"],[29,"flip-turn"],[33,"bite"],[37,"swift"],[42,"crunch"],[46,"double-hit"],[50,"waterfall"],[51,"agility"],[55,"liquidation"],[60,"aqua-tail"],[66,"wave-crash"]],"l":0},"420":{"t":["grass"],"b":[45,35,45,62,53,35],"m":[[1,"tackle"],[1,"morning-sun"],[6,"leafage"],[10,"growth"],[15,"helping-hand"],[15,"grass-knot"],[20,"magical-leaf"],[22,"sunny-day"],[26,"leech-seed"],[30,"take-down"],[34,"giga-drain"],[40,"worry-seed"],[40,"lucky-chant"],[50,"solar-beam"]],"l":0},"421":{"t":["grass"],"b":[70,60,70,87,78,85],"m":[[1,"tackle"],[1,"morning-sun"],[6,"leafage"],[10,"growth"],[15,"helping-hand"],[15,"grass-knot"],[20,"magical-leaf"],[25,"sunny-day"],[28,"leech-seed"],[30,"giga-drain"],[35,"take-down"],[40,"lucky-chant"],[48,"worry-seed"],[54,"solar-beam"]],"l":0},"422":{"t":["water"],"b":[76,48,48,57,62,34],"m":[[1,"mud-slap"],[2,"mud-sport"],[5,"harden"],[6,"water-gun"],[10,"recover"],[11,"mud-bomb"],[15,"water-pulse"],[19,"brine"],[24,"hidden-power"],[29,"ancient-power"],[33,"body-slam"],[37,"waterfall"],[40,"rain-dance"],[42,"scald"],[45,"memento"],[47,"muddy-water"],[51,"earth-power"],[55,"hydro-pump"]],"l":0},"423":{"t":["water","ground"],"b":[111,83,68,92,82,39],"m":[[1,"mud-slap"],[2,"mud-sport"],[5,"water-gun"],[5,"harden"],[10,"recover"],[11,"mud-bomb"],[16,"water-pulse"],[20,"brine"],[24,"hidden-power"],[29,"ancient-power"],[34,"body-slam"],[38,"stomping-tantrum"],[42,"dig"],[46,"rain-dance"],[47,"waterfall"],[52,"scald"],[53,"memento"],[56,"muddy-water"],[60,"earth-power"],[65,"earthquake"],[69,"hydro-pump"]],"l":0},"424":{"t":["normal"],"b":[75,100,66,60,66,115],"m":[[1,"scratch"],[1,"tail-whip"],[4,"sand-attack"],[8,"astonish"],[11,"baton-pass"],[15,"tickle"],[15,"cut"],[20,"fury-swipes"],[25,"screech"],[29,"agility"],[30,"headbutt"],[34,"strength"],[38,"fling"],[39,"nasty-plot"],[45,"take-down"],[65,"double-edge"],[85,"last-resort"]],"l":0},"425":{"t":["ghost","flying"],"b":[90,50,34,60,44,70],"m":[[1,"minimize"],[1,"constrict"],[6,"astonish"],[8,"focus-energy"],[10,"gust"],[14,"payback"],[19,"acrobatics"],[24,"night-shade"],[24,"stockpile"],[24,"spit-up"],[24,"swallow"],[28,"air-cutter"],[32,"hex"],[32,"destiny-bond"],[36,"baton-pass"],[37,"shadow-ball"],[40,"tailwind"],[40,"amnesia"],[41,"fly"],[85,"self-destruct"],[85,"explosion"]],"l":0},"426":{"t":["ghost","flying"],"b":[150,80,44,90,54,80],"m":[[1,"minimize"],[1,"constrict"],[6,"astonish"],[8,"focus-energy"],[11,"gust"],[15,"payback"],[19,"acrobatics"],[24,"stockpile"],[24,"spit-up"],[24,"swallow"],[24,"night-shade"],[28,"air-cutter"],[32,"hex"],[36,"destiny-bond"],[37,"shadow-ball"],[40,"amnesia"],[42,"phantom-force"],[42,"baton-pass"],[46,"air-slash"],[48,"tailwind"],[50,"fly"],[85,"self-destruct"],[85,"explosion"]],"l":0},"427":{"t":["normal"],"b":[55,66,44,44,56,85],"m":[[1,"pound"],[1,"splash"],[1,"foresight"],[1,"frustration"],[4,"defense-curl"],[6,"endure"],[8,"baby-doll-eyes"],[12,"after-you"],[15,"cut"],[20,"double-kick"],[24,"charm"],[28,"baton-pass"],[30,"facade"],[34,"mega-punch"],[36,"agility"],[40,"entrainment"],[44,"flatter"],[48,"bounce"],[52,"healing-wish"],[65,"jump-kick"],[85,"mega-kick"]],"l":0},"428":{"t":["normal"],"b":[65,76,84,54,96,105],"m":[[1,"pound"],[1,"splash"],[1,"foresight"],[1,"frustration"],[4,"defense-curl"],[6,"endure"],[8,"baby-doll-eyes"],[12,"after-you"],[15,"cut"],[20,"return"],[20,"double-kick"],[24,"charm"],[28,"baton-pass"],[30,"facade"],[34,"mega-punch"],[36,"agility"],[40,"entrainment"],[44,"flatter"],[48,"bounce"],[52,"healing-wish"],[65,"jump-kick"],[85,"mega-kick"],[89,"high-jump-kick"]],"l":0},"429":{"t":["ghost"],"b":[60,60,60,105,105,105],"m":[[1,"growl"],[1,"confusion"],[5,"spite"],[10,"astonish"],[14,"confuse-ray"],[19,"night-shade"],[19,"mean-look"],[24,"hex"],[28,"psybeam"],[32,"shadow-ball"],[32,"pain-split"],[37,"payback"],[46,"perish-song"],[50,"power-gem"],[50,"grudge"]],"l":0},"430":{"t":["dark","flying"],"b":[100,125,52,105,52,71],"m":[[1,"astonish"],[6,"peck"],[10,"pursuit"],[11,"haze"],[15,"snarl"],[20,"payback"],[25,"swagger"],[25,"wing-attack"],[29,"thief"],[31,"taunt"],[33,"night-shade"],[35,"nasty-plot"],[35,"mean-look"],[38,"air-slash"],[43,"lash-out"],[47,"dual-wingbeat"],[50,"tailwind"],[51,"fly"],[55,"torment"],[56,"foul-play"],[60,"quash"],[65,"hurricane"],[85,"brave-bird"]],"l":0},"431":{"t":["normal"],"b":[49,55,42,42,37,85],"m":[[1,"fake-out"],[5,"scratch"],[8,"growl"],[13,"hypnosis"],[18,"cut"],[22,"aerial-ace"],[25,"charm"],[26,"feint-attack"],[29,"taunt"],[29,"assist"],[31,"fury-swipes"],[32,"captivate"],[36,"facade"],[41,"sucker-punch"],[44,"attract"],[48,"hone-claws"],[50,"play-rough"]],"l":0},"432":{"t":["normal"],"b":[71,82,64,64,59,112],"m":[[1,"fake-out"],[5,"scratch"],[8,"growl"],[13,"hypnosis"],[18,"cut"],[23,"aerial-ace"],[25,"charm"],[27,"feint-attack"],[29,"taunt"],[29,"assist"],[31,"fury-swipes"],[32,"captivate"],[36,"facade"],[38,"swagger"],[41,"sucker-punch"],[45,"body-slam"],[50,"play-rough"],[52,"attract"],[60,"hone-claws"]],"l":0},"433":{"t":["psychic"],"b":[45,30,50,65,50,45],"m":[[1,"wrap"],[4,"growl"],[7,"astonish"],[11,"confusion"],[13,"yawn"],[19,"entrainment"],[30,"psychic-noise"],[34,"psyshock"],[38,"uproar"],[45,"psychic"],[65,"future-sight"],[85,"last-resort"]],"l":0},"434":{"t":["poison","dark"],"b":[63,63,47,41,41,74],"m":[[1,"scratch"],[5,"poison-gas"],[6,"smokescreen"],[9,"acid-spray"],[14,"fury-swipes"],[15,"focus-energy"],[19,"poison-tail"],[23,"payback"],[24,"screech"],[27,"thief"],[32,"knock-off"],[33,"memento"],[37,"slash"],[41,"toxic"],[42,"venom-drench"],[45,"sucker-punch"],[50,"lash-out"],[55,"crunch"],[59,"poison-jab"],[63,"foul-play"],[68,"gunk-shot"],[85,"belch"],[85,"explosion"]],"l":0},"435":{"t":["poison","dark"],"b":[103,93,67,71,61,84],"m":[[1,"scratch"],[6,"poison-gas"],[6,"smokescreen"],[10,"acid-spray"],[14,"fury-swipes"],[15,"focus-energy"],[19,"poison-tail"],[24,"screech"],[24,"payback"],[28,"thief"],[32,"knock-off"],[33,"memento"],[37,"slash"],[42,"toxic"],[42,"venom-drench"],[46,"sucker-punch"],[50,"lash-out"],[55,"crunch"],[60,"poison-jab"],[64,"flamethrower"],[68,"foul-play"],[73,"gunk-shot"],[85,"belch"],[85,"explosion"]],"l":0},"436":{"t":["steel","psychic"],"b":[57,24,86,24,86,23],"m":[[1,"tackle"],[6,"confusion"],[11,"confuse-ray"],[12,"imprison"],[15,"payback"],[19,"gyro-ball"],[24,"hypnosis"],[24,"safeguard"],[29,"feint-attack"],[33,"extrasensory"],[36,"iron-defense"],[37,"flash-cannon"],[40,"metal-sound"],[42,"heavy-slam"],[45,"heal-block"],[52,"future-sight"]],"l":0},"437":{"t":["steel","psychic"],"b":[67,89,116,79,116,33],"m":[[1,"tackle"],[5,"confusion"],[10,"confuse-ray"],[12,"imprison"],[15,"payback"],[19,"psybeam"],[23,"gyro-ball"],[24,"safeguard"],[28,"hypnosis"],[33,"block"],[33,"feint-attack"],[37,"extrasensory"],[38,"iron-defense"],[41,"flash-cannon"],[44,"metal-sound"],[45,"heal-block"],[46,"zen-headbutt"],[51,"iron-head"],[55,"heavy-slam"],[56,"rain-dance"],[60,"future-sight"]],"l":0},"438":{"t":["rock"],"b":[50,80,95,10,45,10],"m":[[1,"fake-tears"],[1,"copycat"],[4,"flail"],[8,"rock-throw"],[12,"block"],[15,"slam"],[16,"mimic"],[20,"feint-attack"],[24,"tearful-look"],[25,"rock-tomb"],[29,"sucker-punch"],[33,"rock-blast"],[38,"low-kick"],[40,"counter"],[56,"stone-edge"],[76,"double-edge"]],"l":0},"439":{"t":["psychic","fairy"],"b":[20,25,45,70,90,60],"m":[[1,"pound"],[1,"copycat"],[1,"barrier"],[1,"tickle"],[4,"baton-pass"],[8,"encore"],[8,"meditate"],[11,"double-slap"],[15,"confusion"],[16,"role-play"],[20,"protect"],[24,"recycle"],[28,"psybeam"],[29,"substitute"],[32,"mimic"],[33,"psyshock"],[36,"light-screen"],[36,"reflect"],[36,"safeguard"],[36,"trick"],[40,"sucker-punch"],[44,"dazzling-gleam"],[49,"psychic"],[52,"teeter-dance"],[68,"future-sight"]],"l":0},"440":{"t":["normal"],"b":[100,5,5,15,65,30],"m":[[1,"pound"],[1,"copycat"],[1,"minimize"],[4,"defense-curl"],[8,"sweet-kiss"],[9,"refresh"],[13,"disarming-voice"],[17,"echoed-voice"],[20,"charm"],[22,"hidden-power"],[30,"tera-blast"],[45,"uproar"]],"l":0},"441":{"t":["normal","flying"],"b":[76,65,45,92,42,91],"m":[[1,"taunt"],[1,"chatter"],[1,"confide"],[6,"hyper-voice"],[9,"growl"],[9,"mirror-move"],[13,"sing"],[33,"mimic"],[41,"roost"],[49,"parting-shot"],[50,"feather-dance"],[85,"synchronoise"]],"l":0},"442":{"t":["ghost","dark"],"b":[50,92,108,92,108,35],"m":[[1,"pursuit"],[5,"night-shade"],[10,"confuse-ray"],[10,"spite"],[15,"shadow-sneak"],[19,"feint-attack"],[20,"nasty-plot"],[25,"hex"],[30,"memento"],[30,"lash-out"],[40,"curse"],[45,"shadow-ball"],[49,"phantom-force"],[53,"foul-play"],[58,"hypnosis"],[65,"dream-eater"],[65,"poltergeist"]],"l":0},"443":{"t":["dragon","ground"],"b":[58,70,45,40,45,42],"m":[[1,"sand-tomb"],[5,"tackle"],[6,"sand-attack"],[9,"dragon-rage"],[14,"dragon-breath"],[19,"dragon-tail"],[23,"bulldoze"],[27,"bite"],[32,"slash"],[37,"scale-shot"],[41,"dragon-claw"],[45,"dig"],[48,"sandstorm"],[54,"take-down"],[65,"dragon-rush"],[69,"earthquake"],[85,"outrage"]],"l":0},"444":{"t":["dragon","ground"],"b":[68,90,65,50,55,82],"m":[[1,"sand-tomb"],[6,"tackle"],[6,"sand-attack"],[10,"dragon-rage"],[14,"dragon-breath"],[19,"dragon-tail"],[24,"bulldoze"],[28,"bite"],[32,"scale-shot"],[37,"slash"],[42,"dragon-claw"],[50,"dig"],[58,"dual-chop"],[58,"sandstorm"],[65,"earthquake"],[69,"take-down"],[74,"dragon-rush"],[85,"outrage"]],"l":0},"445":{"t":["dragon","ground"],"b":[108,130,95,80,85,102],"m":[[1,"sand-tomb"],[6,"tackle"],[6,"sand-attack"],[11,"dragon-rage"],[15,"dragon-breath"],[19,"dragon-tail"],[24,"bulldoze"],[29,"bite"],[33,"stomping-tantrum"],[38,"scale-shot"],[43,"crunch"],[47,"slash"],[51,"dragon-claw"],[56,"dig"],[62,"sandstorm"],[62,"dual-chop"],[66,"earthquake"],[72,"take-down"],[77,"fire-fang"],[82,"dragon-rush"],[87,"outrage"]],"l":0},"446":{"t":["normal"],"b":[135,85,40,40,85,5],"m":[[1,"lick"],[1,"odor-sleuth"],[4,"defense-curl"],[5,"tackle"],[8,"recycle"],[12,"covet"],[17,"bite"],[20,"stockpile"],[20,"swallow"],[21,"chip-away"],[24,"screech"],[28,"body-slam"],[33,"fling"],[36,"amnesia"],[37,"rollout"],[40,"metronome"],[44,"flail"],[48,"belly-drum"],[49,"take-down"],[49,"natural-gift"],[50,"snatch"],[65,"mega-kick"],[85,"last-resort"]],"l":0},"447":{"t":["fighting"],"b":[40,70,40,35,40,60],"m":[[1,"quick-attack"],[1,"endure"],[1,"foresight"],[8,"metal-claw"],[12,"counter"],[15,"power-up-punch"],[16,"work-up"],[20,"low-kick"],[24,"low-sweep"],[24,"nasty-plot"],[28,"screech"],[30,"brick-break"],[32,"quick-guard"],[40,"swords-dance"],[44,"helping-hand"],[48,"copycat"],[50,"reversal"],[52,"final-gambit"],[70,"close-combat"]],"l":0},"448":{"t":["fighting","steel"],"b":[70,110,70,115,70,90],"m":[[1,"quick-attack"],[1,"endure"],[1,"foresight"],[8,"metal-claw"],[12,"counter"],[15,"power-up-punch"],[16,"work-up"],[16,"laser-focus"],[20,"low-kick"],[24,"calm-mind"],[24,"nasty-plot"],[25,"low-sweep"],[28,"metal-sound"],[28,"screech"],[30,"brick-break"],[32,"quick-guard"],[34,"flash-cannon"],[37,"me-first"],[39,"bone-rush"],[40,"swords-dance"],[43,"dark-pulse"],[44,"heal-pulse"],[44,"helping-hand"],[48,"meteor-mash"],[48,"copycat"],[52,"dragon-pulse"],[52,"final-gambit"],[56,"reversal"],[61,"extreme-speed"],[66,"aura-sphere"],[70,"iron-tail"],[85,"close-combat"],[90,"focus-blast"]],"l":0},"449":{"t":["ground"],"b":[68,72,78,38,42,32],"m":[[1,"sand-attack"],[1,"tackle"],[6,"bite"],[8,"yawn"],[12,"sand-tomb"],[16,"bulldoze"],[21,"dig"],[24,"sandstorm"],[26,"crunch"],[30,"take-down"],[32,"roar"],[36,"rest"],[48,"earthquake"],[48,"fissure"],[52,"slack-off"],[68,"double-edge"]],"l":0},"450":{"t":["ground"],"b":[108,112,118,68,72,47],"m":[[1,"sand-attack"],[1,"tackle"],[6,"bite"],[8,"yawn"],[12,"sand-tomb"],[16,"bulldoze"],[20,"dig"],[24,"sandstorm"],[25,"crunch"],[30,"take-down"],[32,"roar"],[38,"rest"],[48,"earthquake"],[56,"fissure"],[62,"slack-off"],[68,"double-edge"]],"l":0},"451":{"t":["poison","bug"],"b":[40,50,90,30,55,65],"m":[[1,"poison-sting"],[1,"leer"],[3,"hone-claws"],[6,"fell-stinger"],[11,"poison-fang"],[15,"toxic-spikes"],[16,"bite"],[20,"bug-bite"],[24,"knock-off"],[27,"scary-face"],[30,"pin-missile"],[35,"poison-jab"],[39,"toxic"],[44,"night-slash"],[45,"acupressure"],[49,"x-scissor"],[53,"crunch"]],"l":0},"452":{"t":["poison","dark"],"b":[70,90,110,60,75,95],"m":[[1,"poison-sting"],[1,"leer"],[3,"hone-claws"],[6,"fell-stinger"],[10,"poison-fang"],[15,"bite"],[15,"toxic-spikes"],[20,"bug-bite"],[24,"knock-off"],[27,"scary-face"],[30,"pin-missile"],[35,"throat-chop"],[39,"poison-jab"],[43,"toxic"],[48,"x-scissor"],[49,"acupressure"]],"l":0},"453":{"t":["poison","fighting"],"b":[48,61,40,61,40,50],"m":[[1,"poison-sting"],[6,"mud-slap"],[8,"taunt"],[10,"astonish"],[12,"flatter"],[15,"pursuit"],[20,"reversal"],[24,"acid-spray"],[28,"revenge"],[28,"swagger"],[33,"low-sweep"],[38,"low-kick"],[40,"nasty-plot"],[42,"feint-attack"],[46,"venoshock"],[51,"sucker-punch"],[56,"mud-bomb"],[60,"brick-break"],[64,"poison-jab"],[69,"toxic"],[74,"sludge-bomb"],[78,"sludge-wave"],[82,"focus-blast"],[85,"belch"],[87,"gunk-shot"]],"l":0},"454":{"t":["poison","fighting"],"b":[83,106,65,86,65,85],"m":[[1,"poison-sting"],[6,"mud-slap"],[8,"taunt"],[10,"astonish"],[12,"flatter"],[15,"acid-spray"],[20,"pursuit"],[25,"reversal"],[28,"swagger"],[29,"revenge"],[33,"low-sweep"],[38,"low-kick"],[42,"nasty-plot"],[43,"feint-attack"],[47,"venoshock"],[51,"sucker-punch"],[56,"mud-bomb"],[61,"cross-poison"],[65,"brick-break"],[69,"poison-jab"],[74,"toxic"],[79,"focus-blast"],[83,"close-combat"],[85,"belch"],[87,"gunk-shot"]],"l":0},"455":{"t":["grass"],"b":[74,100,72,90,72,46],"m":[[1,"bind"],[1,"growth"],[7,"bite"],[12,"vine-whip"],[17,"sweet-scent"],[21,"ingrain"],[27,"grass-knot"],[31,"giga-drain"],[36,"bullet-seed"],[37,"stockpile"],[37,"spit-up"],[37,"swallow"],[41,"crunch"],[45,"energy-ball"],[47,"wring-out"],[65,"power-whip"]],"l":0},"456":{"t":["water"],"b":[49,49,56,49,61,66],"m":[[1,"pound"],[6,"water-gun"],[13,"rain-dance"],[15,"chilling-water"],[20,"flip-turn"],[24,"brine"],[26,"attract"],[26,"captivate"],[28,"gust"],[29,"safeguard"],[33,"waterfall"],[33,"aqua-ring"],[42,"u-turn"],[46,"bounce"],[49,"tailwind"],[50,"surf"],[54,"soak"],[65,"hydro-pump"]],"l":0},"457":{"t":["water"],"b":[69,69,76,69,86,91],"m":[[1,"pound"],[6,"water-gun"],[13,"rain-dance"],[15,"chilling-water"],[20,"flip-turn"],[25,"brine"],[26,"attract"],[26,"captivate"],[29,"safeguard"],[29,"gust"],[33,"waterfall"],[35,"aqua-ring"],[45,"surf"],[50,"u-turn"],[54,"bounce"],[54,"soak"],[59,"tailwind"],[65,"hydro-pump"]],"l":0},"458":{"t":["water","flying"],"b":[45,20,50,60,120,50],"m":[[1,"tackle"],[6,"water-gun"],[10,"supersonic"],[14,"wing-attack"],[16,"wide-guard"],[19,"confuse-ray"],[20,"agility"],[24,"water-pulse"],[28,"bubble-beam"],[33,"headbutt"],[36,"aqua-ring"],[38,"scald"],[42,"air-slash"],[46,"take-down"],[51,"surf"],[65,"hydro-pump"]],"l":0},"459":{"t":["grass","ice"],"b":[60,62,50,62,60,40],"m":[[1,"leer"],[1,"powder-snow"],[6,"leafage"],[10,"mist"],[13,"grass-whistle"],[15,"trailblaze"],[19,"grassy-glide"],[24,"magical-leaf"],[29,"avalanche"],[30,"swagger"],[33,"ice-punch"],[35,"ingrain"],[37,"giga-drain"],[42,"bullet-seed"],[47,"icicle-spear"],[50,"sheer-cold"],[51,"seed-bomb"],[55,"ice-spinner"],[60,"blizzard"],[70,"wood-hammer"],[85,"leaf-storm"]],"l":0},"460":{"t":["grass","ice"],"b":[90,92,75,92,85,60],"m":[[1,"leer"],[1,"powder-snow"],[6,"leafage"],[10,"mist"],[13,"grass-whistle"],[15,"trailblaze"],[19,"grassy-glide"],[23,"magical-leaf"],[28,"avalanche"],[30,"swagger"],[33,"ice-punch"],[35,"ingrain"],[37,"giga-drain"],[41,"bullet-seed"],[46,"icicle-spear"],[51,"seed-bomb"],[55,"ice-spinner"],[56,"sheer-cold"],[59,"blizzard"],[70,"wood-hammer"],[85,"leaf-storm"]],"l":0},"461":{"t":["dark","ice"],"b":[70,120,65,45,85,125],"m":[[1,"scratch"],[1,"leer"],[6,"taunt"],[10,"feint-attack"],[15,"avalanche"],[20,"knock-off"],[24,"metal-claw"],[30,"fury-swipes"],[35,"ice-punch"],[36,"hone-claws"],[40,"lash-out"],[40,"snatch"],[44,"icicle-spear"],[44,"punishment"],[48,"ice-spinner"],[48,"nasty-plot"],[48,"agility"],[53,"throat-chop"],[54,"screech"],[58,"beat-up"],[62,"fling"],[66,"foul-play"],[71,"slash"],[80,"triple-axel"]],"l":0},"462":{"t":["electric","steel"],"b":[70,70,115,130,90,60],"m":[[1,"tackle"],[5,"thunder-shock"],[9,"supersonic"],[11,"electric-terrain"],[14,"thunder-wave"],[19,"magnet-bomb"],[23,"electro-ball"],[24,"screech"],[27,"sonic-boom"],[28,"magnet-rise"],[32,"gyro-ball"],[37,"mirror-shot"],[41,"thunderbolt"],[45,"flash-cannon"],[46,"metal-sound"],[50,"swift"],[52,"light-screen"],[55,"tri-attack"],[58,"lock-on"],[63,"thunder"],[83,"zap-cannon"]],"l":0},"463":{"t":["normal"],"b":[110,85,95,80,95,50],"m":[[1,"defense-curl"],[1,"lick"],[6,"rollout"],[10,"acid"],[14,"supersonic"],[19,"rage"],[24,"disable"],[24,"cut"],[28,"hidden-power"],[32,"stomp"],[37,"headbutt"],[41,"me-first"],[42,"screech"],[42,"mega-punch"],[45,"refresh"],[46,"knock-off"],[56,"gyro-ball"],[57,"wring-out"],[60,"belly-drum"],[76,"thrash"],[85,"power-whip"],[89,"skull-bash"]],"l":0},"464":{"t":["ground","rock"],"b":[115,140,130,55,55,40],"m":[[1,"tackle"],[1,"tail-whip"],[1,"sand-attack"],[6,"smack-down"],[11,"fury-attack"],[15,"bulldoze"],[19,"rock-tomb"],[20,"scary-face"],[24,"horn-attack"],[29,"chip-away"],[33,"stomping-tantrum"],[37,"rock-blast"],[42,"dig"],[46,"take-down"],[50,"leer"],[60,"hammer-arm"],[65,"earthquake"],[68,"horn-drill"],[70,"stone-edge"],[75,"rock-wrecker"],[85,"megahorn"]],"l":0},"465":{"t":["grass"],"b":[100,100,125,110,50,50],"m":[[1,"bind"],[5,"absorb"],[8,"growth"],[10,"stun-spore"],[15,"confusion"],[19,"mega-drain"],[23,"grass-knot"],[28,"vine-whip"],[32,"poison-powder"],[33,"natural-gift"],[36,"ancient-power"],[39,"leech-seed"],[41,"knock-off"],[44,"tickle"],[46,"bullet-seed"],[46,"wring-out"],[49,"amnesia"],[50,"seed-bomb"],[52,"ingrain"],[54,"giga-drain"],[56,"grassy-terrain"],[56,"block"],[59,"sleep-powder"],[64,"slam"],[68,"energy-ball"],[72,"power-whip"],[85,"solar-beam"],[90,"leaf-storm"]],"l":0},"466":{"t":["electric"],"b":[75,123,67,95,85,95],"m":[[1,"leer"],[1,"quick-attack"],[5,"thunder-shock"],[8,"charge"],[12,"swift"],[17,"charge-beam"],[21,"electroweb"],[24,"screech"],[25,"electro-ball"],[30,"shock-wave"],[35,"thunder-wave"],[39,"thunder-punch"],[43,"low-kick"],[48,"wild-charge"],[52,"light-screen"],[64,"giga-impact"],[65,"electric-terrain"],[68,"supercell-slam"]],"l":0},"467":{"t":["fire"],"b":[75,95,67,125,95,83],"m":[[1,"leer"],[1,"smog"],[5,"ember"],[8,"smokescreen"],[12,"feint-attack"],[17,"clear-smog"],[22,"incinerate"],[24,"scary-face"],[26,"confuse-ray"],[30,"flame-burst"],[35,"mystical-fire"],[40,"lava-plume"],[44,"low-kick"],[48,"heat-wave"],[52,"sunny-day"],[64,"hyper-beam"],[69,"fire-blast"],[85,"overheat"]],"l":0},"468":{"t":["fairy","flying"],"b":[85,50,95,120,115,80],"m":[[1,"pound"],[1,"growl"],[6,"sweet-kiss"],[8,"life-dew"],[10,"fairy-wind"],[12,"charm"],[15,"aerial-ace"],[17,"encore"],[20,"yawn"],[20,"draining-kiss"],[24,"metronome"],[25,"ancient-power"],[25,"bestow"],[28,"after-you"],[30,"dazzling-gleam"],[36,"safeguard"],[40,"follow-me"],[40,"aura-sphere"],[44,"baton-pass"],[45,"fly"],[50,"air-slash"],[52,"wish"],[70,"double-edge"],[85,"last-resort"]],"l":0},"469":{"t":["bug","flying"],"b":[86,76,86,116,56,95],"m":[[1,"tackle"],[1,"foresight"],[6,"gust"],[11,"double-team"],[14,"sonic-boom"],[17,"detect"],[18,"air-cutter"],[22,"struggle-bug"],[27,"silver-wind"],[30,"string-shot"],[32,"supersonic"],[36,"uproar"],[40,"pursuit"],[45,"air-slash"],[46,"screech"],[50,"ancient-power"],[54,"hypnosis"],[58,"bug-buzz"]],"l":0},"470":{"t":["grass"],"b":[65,110,130,60,65,95],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"double-kick"],[15,"baby-doll-eyes"],[17,"grass-whistle"],[20,"leech-seed"],[20,"refresh"],[25,"magical-leaf"],[29,"bite"],[30,"synthesis"],[30,"copycat"],[33,"razor-leaf"],[35,"sunny-day"],[35,"baton-pass"],[36,"focus-energy"],[38,"headbutt"],[43,"bullet-seed"],[45,"swords-dance"],[45,"charm"],[45,"trump-card"],[47,"seed-bomb"],[51,"take-down"],[56,"leaf-blade"],[70,"double-edge"],[85,"last-resort"],[85,"solar-blade"],[90,"skull-bash"]],"l":0},"471":{"t":["ice"],"b":[65,60,110,130,95,65],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[5,"covet"],[10,"double-kick"],[15,"icy-wind"],[15,"baby-doll-eyes"],[20,"frost-breath"],[20,"refresh"],[24,"swift"],[28,"bite"],[29,"barrier"],[30,"copycat"],[35,"snowscape"],[35,"hail"],[35,"baton-pass"],[36,"focus-energy"],[40,"freeze-dry"],[45,"mirror-coat"],[45,"ice-beam"],[45,"charm"],[45,"trump-card"],[65,"blizzard"],[85,"last-resort"]],"l":0},"472":{"t":["ground","flying"],"b":[75,95,125,45,75,95],"m":[[1,"poison-sting"],[4,"sand-attack"],[7,"harden"],[13,"quick-attack"],[17,"sand-tomb"],[21,"aerial-ace"],[26,"bulldoze"],[30,"fury-cutter"],[34,"poison-tail"],[35,"screech"],[39,"knock-off"],[44,"night-slash"],[48,"slash"],[50,"swords-dance"],[52,"u-turn"],[55,"guillotine"],[57,"dig"],[62,"dual-wingbeat"],[66,"x-scissor"],[70,"sky-uppercut"],[75,"crabhammer"],[80,"earthquake"]],"l":0},"473":{"t":["ice","ground"],"b":[110,130,80,70,60,80],"m":[[1,"mud-slap"],[1,"odor-sleuth"],[5,"mud-sport"],[6,"tackle"],[10,"powder-snow"],[14,"flail"],[19,"sand-tomb"],[20,"mist"],[21,"hail"],[24,"ice-shard"],[25,"endure"],[28,"avalanche"],[32,"bulldoze"],[37,"amnesia"],[37,"fury-attack"],[42,"ice-fang"],[46,"stomping-tantrum"],[50,"icicle-spear"],[55,"dig"],[58,"scary-face"],[60,"double-hit"],[64,"take-down"],[68,"earthquake"],[84,"thrash"]],"l":0},"474":{"t":["normal"],"b":[85,80,70,135,75,90],"m":[[1,"tackle"],[1,"defense-curl"],[1,"conversion"],[1,"recycle"],[1,"magnet-rise"],[1,"nasty-plot"],[1,"trick-room"],[4,"sharpen"],[15,"thunder-shock"],[18,"barrier"],[20,"swift"],[24,"psybeam"],[25,"conversion-2"],[28,"thunder-wave"],[30,"agility"],[33,"signal-beam"],[34,"embargo"],[35,"recover"],[38,"tera-blast"],[42,"discharge"],[46,"uproar"],[50,"magic-coat"],[55,"lock-on"],[65,"hyper-beam"],[85,"zap-cannon"]],"l":0},"475":{"t":["psychic","fighting"],"b":[68,125,65,65,115,80],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[9,"helping-hand"],[11,"hypnosis"],[14,"lucky-chant"],[15,"teleport"],[15,"psybeam"],[16,"draining-kiss"],[19,"reversal"],[20,"magical-leaf"],[23,"life-dew"],[24,"low-kick"],[28,"protect"],[28,"charm"],[29,"low-sweep"],[29,"imprison"],[30,"dazzling-gleam"],[33,"aerial-ace"],[33,"calm-mind"],[35,"swords-dance"],[37,"slash"],[38,"psychic"],[42,"psycho-cut"],[46,"brick-break"],[49,"heal-pulse"],[50,"leaf-blade"],[54,"zen-headbutt"],[56,"wide-guard"],[56,"quick-guard"],[58,"future-sight"],[62,"close-combat"],[65,"dream-eater"],[68,"night-slash"]],"l":0},"476":{"t":["rock","steel"],"b":[60,55,145,75,150,40],"m":[[1,"tackle"],[4,"iron-defense"],[4,"harden"],[6,"tri-attack"],[7,"block"],[10,"rock-throw"],[15,"magnet-bomb"],[16,"rest"],[20,"thunder-wave"],[24,"rock-tomb"],[28,"spark"],[33,"rock-slide"],[34,"sandstorm"],[38,"power-gem"],[42,"flash-cannon"],[43,"lock-on"],[46,"discharge"],[51,"earth-power"],[55,"body-press"],[70,"zap-cannon"],[85,"meteor-beam"]],"l":0},"477":{"t":["ghost"],"b":[45,100,135,65,135,45],"m":[[1,"leer"],[1,"astonish"],[4,"disable"],[8,"shadow-sneak"],[12,"confuse-ray"],[14,"foresight"],[16,"night-shade"],[21,"payback"],[26,"will-o-wisp"],[28,"mean-look"],[32,"hex"],[36,"curse"],[42,"shadow-ball"],[47,"shadow-punch"],[51,"phantom-force"],[54,"destiny-bond"],[65,"poltergeist"],[85,"future-sight"]],"l":0},"478":{"t":["ice","ghost"],"b":[70,80,70,80,70,110],"m":[[1,"astonish"],[5,"leer"],[6,"powder-snow"],[10,"double-team"],[11,"headbutt"],[15,"avalanche"],[19,"ice-fang"],[20,"protect"],[24,"draining-kiss"],[30,"icicle-spear"],[34,"ice-spinner"],[39,"hex"],[40,"snowscape"],[41,"captivate"],[44,"ice-beam"],[45,"hail"],[48,"bite"],[52,"confuse-ray"],[54,"aurora-veil"],[57,"wake-up-slap"],[61,"destiny-bond"],[62,"will-o-wisp"],[66,"crunch"],[70,"shadow-ball"],[75,"poltergeist"],[80,"blizzard"],[85,"triple-axel"]],"l":0},"479":{"t":["electric","ghost"],"b":[50,50,77,95,77,91],"m":[[1,"double-team"],[1,"astonish"],[5,"thunder-shock"],[10,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[19,"electroweb"],[24,"night-shade"],[29,"electro-ball"],[33,"thunder-wave"],[37,"ominous-wind"],[40,"substitute"],[42,"shock-wave"],[45,"trick"],[47,"volt-switch"],[51,"shadow-ball"],[55,"thunderbolt"],[60,"uproar"],[65,"thunder"]],"l":0},"480":{"t":["psychic"],"b":[75,75,130,75,130,95],"m":[[1,"confusion"],[1,"rest"],[1,"natural-gift"],[7,"swift"],[14,"endure"],[21,"psybeam"],[28,"imprison"],[30,"psycho-cut"],[34,"mystical-power"],[38,"psychic-noise"],[42,"amnesia"],[49,"zen-headbutt"],[56,"yawn"],[69,"flail"],[77,"memento"],[84,"psychic"],[88,"future-sight"]],"l":1},"481":{"t":["psychic"],"b":[80,105,105,105,105,80],"m":[[1,"confusion"],[1,"rest"],[1,"natural-gift"],[7,"swift"],[14,"protect"],[21,"psybeam"],[28,"imprison"],[30,"psycho-cut"],[31,"lucky-chant"],[35,"mystical-power"],[39,"psychic-noise"],[42,"charm"],[49,"zen-headbutt"],[56,"flatter"],[69,"psychic"],[70,"copycat"],[77,"healing-wish"],[85,"future-sight"]],"l":1},"482":{"t":["psychic"],"b":[75,125,70,125,70,115],"m":[[1,"confusion"],[1,"rest"],[1,"natural-gift"],[7,"swift"],[14,"detect"],[21,"psybeam"],[28,"imprison"],[30,"psycho-cut"],[35,"mystical-power"],[42,"nasty-plot"],[49,"zen-headbutt"],[56,"uproar"],[76,"psychic"],[85,"future-sight"],[85,"last-resort"],[85,"explosion"]],"l":1},"483":{"t":["steel","dragon"],"b":[100,120,120,150,100,90],"m":[[1,"scary-face"],[1,"metal-claw"],[8,"dragon-breath"],[16,"ancient-power"],[24,"slash"],[30,"scale-shot"],[35,"iron-head"],[40,"flash-cannon"],[44,"dragon-claw"],[48,"dragon-pulse"],[50,"heal-block"],[53,"aura-sphere"],[57,"power-gem"],[64,"metal-burst"],[72,"earth-power"],[85,"outrage"],[90,"draco-meteor"],[94,"roar-of-time"]],"l":1},"484":{"t":["water","dragon"],"b":[90,120,100,150,120,100],"m":[[1,"scary-face"],[1,"water-pulse"],[8,"dragon-breath"],[15,"brine"],[20,"ancient-power"],[24,"slash"],[30,"scale-shot"],[32,"aqua-ring"],[45,"liquidation"],[49,"dragon-pulse"],[50,"heal-block"],[53,"surf"],[58,"aura-sphere"],[63,"power-gem"],[72,"earth-power"],[80,"spacial-rend"],[85,"draco-meteor"],[90,"hydro-pump"]],"l":1},"485":{"t":["fire","steel"],"b":[91,90,106,130,106,77],"m":[[1,"leer"],[1,"fire-spin"],[6,"metal-claw"],[12,"ancient-power"],[17,"incinerate"],[24,"scary-face"],[30,"iron-head"],[34,"burning-jealousy"],[39,"flash-cannon"],[44,"crunch"],[48,"lava-plume"],[48,"metal-sound"],[52,"flamethrower"],[57,"earth-power"],[62,"heat-wave"],[66,"magma-storm"],[70,"stone-edge"],[75,"fire-blast"],[85,"overheat"]],"l":1},"486":{"t":["normal"],"b":[110,160,110,80,110,100],"m":[[1,"pound"],[1,"foresight"],[5,"dizzy-punch"],[9,"fire-punch"],[14,"ice-punch"],[19,"thunder-punch"],[23,"confuse-ray"],[24,"protect"],[27,"payback"],[32,"revenge"],[37,"knock-off"],[41,"strength"],[45,"body-press"],[48,"wide-guard"],[50,"body-slam"],[55,"rock-climb"],[59,"zen-headbutt"],[63,"heavy-slam"],[68,"hammer-arm"],[73,"giga-impact"],[78,"crush-grip"],[85,"superpower"]],"l":1},"487":{"t":["ghost","dragon"],"b":[150,100,120,100,120,90],"m":[[1,"shadow-sneak"],[1,"defog"],[6,"ominous-wind"],[10,"dragon-breath"],[14,"ancient-power"],[21,"hex"],[28,"slash"],[32,"shadow-ball"],[35,"scary-face"],[45,"dragon-pulse"],[49,"pain-split"],[50,"phantom-force"],[50,"heal-block"],[56,"aura-sphere"],[65,"poltergeist"],[70,"earth-power"],[84,"destiny-bond"],[85,"shadow-force"],[90,"outrage"],[94,"draco-meteor"]],"l":1},"488":{"t":["psychic"],"b":[120,70,110,75,120,85],"m":[[1,"confusion"],[1,"double-team"],[6,"mist"],[12,"aurora-beam"],[18,"psybeam"],[24,"ally-switch"],[24,"psycho-shift"],[30,"slash"],[34,"zen-headbutt"],[39,"psyshock"],[42,"moonlight"],[48,"safeguard"],[50,"psychic"],[60,"moonblast"],[72,"lunar-dance"],[72,"lunar-blessing"],[80,"future-sight"]],"l":1},"489":{"t":["water"],"b":[80,80,80,80,80,80],"m":[[1,"water-gun"],[1,"water-sport"],[9,"charm"],[15,"chilling-water"],[20,"flip-turn"],[25,"brine"],[29,"supersonic"],[31,"acid-armor"],[33,"waterfall"],[45,"liquidation"],[50,"surf"],[54,"aqua-ring"],[65,"hydro-pump"],[69,"rain-dance"],[75,"take-heart"]],"l":1},"490":{"t":["water"],"b":[100,100,100,100,100,100],"m":[[1,"water-gun"],[1,"tail-glow"],[1,"heart-swap"],[1,"water-sport"],[9,"charm"],[15,"chilling-water"],[19,"flip-turn"],[24,"brine"],[29,"supersonic"],[31,"acid-armor"],[33,"waterfall"],[45,"liquidation"],[50,"surf"],[54,"aqua-ring"],[65,"hydro-pump"],[69,"rain-dance"],[76,"take-heart"]],"l":1},"491":{"t":["dark"],"b":[70,90,90,135,90,125],"m":[[1,"disable"],[1,"ominous-wind"],[11,"quick-attack"],[15,"fling"],[19,"payback"],[24,"snarl"],[28,"dark-void"],[35,"night-shade"],[38,"nightmare"],[45,"foul-play"],[47,"double-team"],[57,"haze"],[65,"dark-pulse"],[75,"nasty-plot"],[75,"embargo"],[84,"dream-eater"]],"l":1},"492":{"t":["grass"],"b":[100,100,100,100,100,100],"m":[[1,"growth"],[1,"defense-curl"],[10,"magical-leaf"],[19,"leech-seed"],[28,"synthesis"],[30,"giga-drain"],[34,"bullet-seed"],[37,"sweet-scent"],[38,"seed-bomb"],[45,"petal-blizzard"],[46,"natural-gift"],[50,"play-rough"],[55,"worry-seed"],[64,"grassy-terrain"],[64,"aromatherapy"],[66,"solar-beam"],[82,"sweet-kiss"],[82,"grass-whistle"],[86,"seed-flare"],[91,"healing-wish"],[91,"lucky-chant"],[100,"leaf-storm"]],"l":1},"493":{"t":["normal"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[24,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment"]],"l":1},"494":{"t":["psychic","fire"],"b":[100,100,100,100,100,100],"m":[[1,"quick-attack"],[1,"focus-energy"],[4,"confusion"],[7,"flame-charge"],[7,"work-up"],[14,"incinerate"],[28,"headbutt"],[31,"psyshock"],[35,"endure"],[45,"psychic"],[56,"reversal"],[65,"inferno"],[68,"searing-shot"],[85,"double-edge"],[88,"flare-blitz"],[91,"future-sight"],[91,"final-gambit"],[94,"overheat"],[97,"v-create"]],"l":1},"495":{"t":["grass"],"b":[45,45,55,45,55,63],"m":[[1,"tackle"],[4,"leer"],[7,"vine-whip"],[13,"growth"],[15,"trailblaze"],[19,"leech-seed"],[20,"grassy-glide"],[25,"grass-knot"],[29,"magical-leaf"],[31,"coil"],[33,"leaf-tornado"],[37,"gastro-acid"],[37,"wring-out"],[38,"slam"],[43,"leaf-blade"],[48,"leaf-storm"]],"l":0},"496":{"t":["grass"],"b":[60,60,75,60,75,83],"m":[[1,"tackle"],[4,"leer"],[7,"vine-whip"],[13,"growth"],[15,"trailblaze"],[19,"grassy-glide"],[20,"leech-seed"],[24,"grass-knot"],[29,"magical-leaf"],[33,"leaf-tornado"],[36,"coil"],[37,"slam"],[37,"wring-out"],[42,"leaf-blade"],[44,"gastro-acid"],[52,"leaf-storm"]],"l":0},"497":{"t":["grass"],"b":[75,75,95,75,95,113],"m":[[1,"tackle"],[4,"leer"],[7,"vine-whip"],[13,"growth"],[15,"trailblaze"],[19,"grassy-glide"],[20,"leech-seed"],[23,"grass-knot"],[28,"magical-leaf"],[33,"leaf-tornado"],[37,"slam"],[37,"wring-out"],[38,"coil"],[42,"leaf-blade"],[50,"gastro-acid"],[52,"leaf-storm"]],"l":0},"498":{"t":["fire"],"b":[65,63,45,45,45,45],"m":[[1,"tackle"],[3,"tail-whip"],[7,"ember"],[9,"endure"],[9,"odor-sleuth"],[13,"defense-curl"],[15,"flame-charge"],[20,"smog"],[24,"rollout"],[29,"take-down"],[34,"heat-crash"],[38,"fire-punch"],[39,"roar"],[42,"assurance"],[51,"head-smash"],[71,"flare-blitz"]],"l":0},"499":{"t":["fire","fighting"],"b":[90,93,55,70,55,55],"m":[[1,"tackle"],[3,"tail-whip"],[7,"ember"],[9,"endure"],[9,"odor-sleuth"],[12,"arm-thrust"],[13,"defense-curl"],[17,"flame-charge"],[21,"low-kick"],[25,"low-sweep"],[30,"smog"],[35,"rollout"],[39,"take-down"],[43,"brick-break"],[47,"roar"],[48,"fire-punch"],[53,"heat-crash"],[57,"assurance"],[61,"head-smash"],[76,"flare-blitz"],[85,"close-combat"]],"l":0},"500":{"t":["fire","fighting"],"b":[110,123,65,100,65,65],"m":[[1,"tackle"],[3,"tail-whip"],[7,"ember"],[9,"endure"],[9,"odor-sleuth"],[11,"arm-thrust"],[13,"defense-curl"],[16,"flame-charge"],[21,"low-kick"],[25,"low-sweep"],[29,"smog"],[34,"rollout"],[39,"take-down"],[43,"brick-break"],[47,"fire-punch"],[52,"body-press"],[55,"roar"],[57,"heat-crash"],[61,"assurance"],[65,"head-smash"],[78,"flare-blitz"],[85,"close-combat"]],"l":0},"501":{"t":["water"],"b":[55,55,45,63,45,45],"m":[[1,"tackle"],[5,"tail-whip"],[7,"water-gun"],[11,"soak"],[11,"water-sport"],[13,"focus-energy"],[15,"chilling-water"],[19,"flip-turn"],[24,"razor-shell"],[29,"fury-cutter"],[31,"encore"],[33,"aerial-ace"],[37,"revenge"],[41,"swords-dance"],[42,"waterfall"],[47,"scald"],[51,"retaliate"],[57,"hydro-pump"]],"l":0},"502":{"t":["water"],"b":[75,75,60,83,60,60],"m":[[1,"tackle"],[5,"tail-whip"],[7,"water-gun"],[11,"soak"],[11,"water-sport"],[13,"focus-energy"],[15,"chilling-water"],[19,"flip-turn"],[23,"razor-shell"],[28,"fury-cutter"],[33,"revenge"],[37,"aerial-ace"],[37,"encore"],[41,"waterfall"],[46,"scald"],[50,"swords-dance"],[51,"aqua-tail"],[55,"retaliate"],[65,"hydro-pump"]],"l":0},"503":{"t":["water"],"b":[95,100,85,108,70,70],"m":[[1,"tackle"],[5,"tail-whip"],[7,"water-gun"],[11,"soak"],[11,"water-sport"],[13,"focus-energy"],[15,"chilling-water"],[20,"flip-turn"],[24,"razor-shell"],[28,"fury-cutter"],[33,"revenge"],[38,"aerial-ace"],[39,"encore"],[42,"waterfall"],[47,"scald"],[52,"aqua-tail"],[56,"retaliate"],[58,"swords-dance"],[60,"slash"],[65,"hydro-pump"],[75,"megahorn"]],"l":0},"504":{"t":["normal"],"b":[45,55,39,35,39,42],"m":[[1,"tackle"],[3,"leer"],[6,"bite"],[8,"bide"],[11,"detect"],[13,"sand-attack"],[15,"cut"],[20,"crunch"],[23,"after-you"],[25,"hypnosis"],[26,"focus-energy"],[28,"work-up"],[29,"super-fang"],[33,"nasty-plot"],[34,"facade"],[36,"mean-look"],[38,"baton-pass"],[39,"hyper-fang"]],"l":0},"505":{"t":["normal"],"b":[60,85,69,60,69,77],"m":[[1,"tackle"],[3,"leer"],[6,"bite"],[8,"bide"],[11,"detect"],[13,"sand-attack"],[15,"cut"],[20,"crunch"],[25,"hypnosis"],[25,"after-you"],[28,"work-up"],[29,"confuse-ray"],[29,"focus-energy"],[32,"psych-up"],[33,"super-fang"],[38,"facade"],[39,"nasty-plot"],[43,"strength"],[43,"mean-look"],[46,"baton-pass"],[85,"double-edge"]],"l":0},"506":{"t":["normal"],"b":[45,60,45,25,45,55],"m":[[1,"tackle"],[1,"leer"],[4,"work-up"],[5,"odor-sleuth"],[8,"bite"],[12,"retaliate"],[17,"baby-doll-eyes"],[20,"play-rough"],[25,"crunch"],[30,"take-down"],[32,"helping-hand"],[36,"reversal"],[40,"roar"],[48,"giga-impact"],[85,"last-resort"]],"l":0},"507":{"t":["normal"],"b":[65,80,65,35,65,60],"m":[[1,"tackle"],[1,"leer"],[4,"work-up"],[5,"odor-sleuth"],[8,"bite"],[13,"retaliate"],[19,"baby-doll-eyes"],[24,"play-rough"],[30,"crunch"],[36,"take-down"],[42,"helping-hand"],[48,"reversal"],[54,"roar"],[66,"giga-impact"],[85,"last-resort"]],"l":0},"508":{"t":["normal"],"b":[85,110,90,45,90,80],"m":[[1,"tackle"],[1,"leer"],[4,"work-up"],[5,"odor-sleuth"],[8,"bite"],[13,"retaliate"],[19,"baby-doll-eyes"],[24,"play-rough"],[30,"crunch"],[38,"take-down"],[46,"helping-hand"],[54,"reversal"],[62,"roar"],[74,"giga-impact"],[85,"last-resort"]],"l":0},"509":{"t":["dark"],"b":[41,50,37,50,37,66],"m":[[1,"scratch"],[1,"growl"],[4,"sand-attack"],[5,"fake-out"],[6,"assist"],[12,"fury-swipes"],[16,"pursuit"],[16,"torment"],[21,"payback"],[24,"hone-claws"],[26,"snarl"],[30,"thief"],[32,"nasty-plot"],[33,"captivate"],[34,"sucker-punch"],[39,"slash"],[39,"snatch"],[44,"dark-pulse"],[48,"play-rough"],[53,"foul-play"]],"l":0},"510":{"t":["dark"],"b":[64,88,50,88,50,106],"m":[[1,"scratch"],[1,"growl"],[4,"sand-attack"],[5,"fake-out"],[6,"assist"],[12,"fury-swipes"],[16,"torment"],[16,"pursuit"],[20,"payback"],[25,"snarl"],[28,"hone-claws"],[30,"thief"],[33,"captivate"],[34,"slash"],[38,"taunt"],[39,"dark-pulse"],[39,"snatch"],[40,"nasty-plot"],[45,"foul-play"],[52,"play-rough"]],"l":0},"511":{"t":["grass"],"b":[50,53,48,53,48,64],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[12,"vine-whip"],[16,"fury-swipes"],[16,"leech-seed"],[21,"bite"],[25,"torment"],[26,"seed-bomb"],[30,"fling"],[34,"acrobatics"],[37,"recycle"],[39,"grass-knot"],[40,"natural-gift"],[44,"crunch"],[48,"energy-ball"],[65,"solar-beam"]],"l":0},"512":{"t":["grass"],"b":[75,98,63,98,63,101],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[12,"vine-whip"],[16,"fury-swipes"],[16,"leech-seed"],[20,"grass-knot"],[25,"bite"],[25,"torment"],[30,"seed-bomb"],[34,"fling"],[37,"recycle"],[38,"acrobatics"],[40,"natural-gift"],[43,"crunch"],[48,"energy-ball"],[65,"solar-beam"]],"l":0},"513":{"t":["fire"],"b":[50,53,48,53,48,64],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[12,"incinerate"],[16,"yawn"],[17,"fury-swipes"],[21,"bite"],[25,"flame-burst"],[25,"amnesia"],[30,"fling"],[35,"acrobatics"],[37,"recycle"],[40,"natural-gift"],[43,"crunch"],[63,"fire-blast"],[83,"overheat"]],"l":0},"514":{"t":["fire"],"b":[75,98,63,98,63,101],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[11,"incinerate"],[16,"fury-swipes"],[16,"yawn"],[21,"bite"],[25,"flame-burst"],[25,"amnesia"],[29,"fling"],[34,"acrobatics"],[37,"recycle"],[40,"natural-gift"],[43,"crunch"],[63,"fire-blast"],[83,"overheat"]],"l":0},"515":{"t":["water"],"b":[50,53,48,53,48,64],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[11,"water-gun"],[15,"fury-swipes"],[16,"water-sport"],[20,"bite"],[25,"scald"],[25,"taunt"],[29,"fling"],[33,"acrobatics"],[37,"recycle"],[40,"natural-gift"],[43,"crunch"],[48,"surf"]],"l":0},"516":{"t":["water"],"b":[75,98,63,98,63,101],"m":[[1,"scratch"],[1,"play-nice"],[4,"leer"],[7,"lick"],[12,"water-gun"],[16,"fury-swipes"],[16,"water-sport"],[20,"bite"],[25,"scald"],[25,"taunt"],[30,"fling"],[34,"acrobatics"],[37,"recycle"],[40,"natural-gift"],[43,"crunch"],[48,"surf"],[65,"hydro-pump"]],"l":0},"517":{"t":["psychic"],"b":[76,25,45,67,55,24],"m":[[1,"defense-curl"],[1,"stored-power"],[5,"psywave"],[5,"lucky-chant"],[10,"hypnosis"],[12,"imprison"],[15,"psybeam"],[16,"moonlight"],[20,"magic-coat"],[28,"calm-mind"],[28,"psyshock"],[29,"nightmare"],[32,"yawn"],[36,"psychic"],[41,"moonblast"],[43,"telekinesis"],[52,"wonder-room"],[60,"future-sight"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"518":{"t":["psychic"],"b":[116,55,85,107,95,29],"m":[[1,"defense-curl"],[1,"stored-power"],[5,"psywave"],[5,"lucky-chant"],[10,"hypnosis"],[12,"imprison"],[15,"psybeam"],[16,"moonlight"],[20,"magic-coat"],[28,"calm-mind"],[28,"psyshock"],[29,"nightmare"],[32,"yawn"],[36,"psychic"],[41,"moonblast"],[43,"telekinesis"],[52,"wonder-room"],[60,"future-sight"],[65,"dream-eater"],[85,"synchronoise"]],"l":0},"519":{"t":["normal","flying"],"b":[50,55,50,36,30,43],"m":[[1,"gust"],[1,"growl"],[4,"leer"],[8,"quick-attack"],[12,"taunt"],[15,"aerial-ace"],[20,"swagger"],[24,"feather-dance"],[28,"detect"],[30,"secret-power"],[36,"roost"],[40,"tailwind"],[50,"sky-attack"]],"l":0},"520":{"t":["normal","flying"],"b":[62,77,62,50,42,65],"m":[[1,"gust"],[1,"growl"],[4,"leer"],[8,"quick-attack"],[12,"taunt"],[15,"aerial-ace"],[20,"swagger"],[26,"feather-dance"],[30,"secret-power"],[34,"detect"],[44,"roost"],[50,"tailwind"],[50,"sky-attack"]],"l":0},"521":{"t":["normal","flying"],"b":[80,115,80,65,55,93],"m":[[1,"gust"],[1,"growl"],[4,"leer"],[8,"quick-attack"],[12,"taunt"],[15,"aerial-ace"],[20,"swagger"],[26,"feather-dance"],[30,"secret-power"],[36,"detect"],[50,"roost"],[50,"sky-attack"],[58,"tailwind"]],"l":0},"522":{"t":["electric"],"b":[45,60,32,50,32,76],"m":[[1,"quick-attack"],[4,"tail-whip"],[8,"charge"],[11,"shock-wave"],[16,"thunder-wave"],[21,"flame-charge"],[25,"pursuit"],[29,"spark"],[33,"agility"],[34,"stomp"],[39,"discharge"],[43,"wild-charge"],[55,"supercell-slam"],[75,"thrash"]],"l":0},"523":{"t":["electric"],"b":[75,100,63,80,63,116],"m":[[1,"quick-attack"],[4,"tail-whip"],[8,"charge"],[11,"shock-wave"],[15,"thunder-wave"],[20,"flame-charge"],[25,"pursuit"],[29,"spark"],[33,"stomp"],[42,"agility"],[47,"wild-charge"],[58,"ion-deluge"],[65,"supercell-slam"],[85,"thrash"]],"l":0},"524":{"t":["rock"],"b":[55,75,85,25,25,15],"m":[[1,"sand-attack"],[1,"tackle"],[4,"harden"],[8,"stealth-rock"],[12,"mud-slap"],[16,"rock-tomb"],[20,"iron-defense"],[24,"headbutt"],[29,"rock-slide"],[33,"rock-blast"],[36,"sandstorm"],[52,"stone-edge"],[85,"explosion"]],"l":0},"525":{"t":["rock"],"b":[70,105,105,50,40,20],"m":[[1,"sand-attack"],[1,"tackle"],[4,"harden"],[8,"stealth-rock"],[10,"power-gem"],[14,"mud-slap"],[18,"rock-tomb"],[20,"iron-defense"],[24,"headbutt"],[30,"rock-slide"],[36,"rock-blast"],[42,"sandstorm"],[56,"stone-edge"],[85,"explosion"]],"l":0},"526":{"t":["rock"],"b":[85,135,130,60,80,25],"m":[[1,"sand-attack"],[1,"tackle"],[4,"harden"],[8,"stealth-rock"],[10,"power-gem"],[15,"mud-slap"],[19,"rock-tomb"],[20,"iron-defense"],[24,"headbutt"],[30,"rock-slide"],[36,"rock-blast"],[42,"sandstorm"],[56,"stone-edge"],[85,"explosion"]],"l":0},"527":{"t":["psychic","flying"],"b":[65,45,43,55,43,72],"m":[[1,"gust"],[1,"attract"],[4,"odor-sleuth"],[5,"confusion"],[10,"endeavor"],[15,"air-cutter"],[20,"imprison"],[25,"assurance"],[30,"amnesia"],[30,"psycho-cut"],[34,"zen-headbutt"],[39,"psyshock"],[44,"air-slash"],[45,"calm-mind"],[48,"psychic"],[55,"simple-beam"],[60,"future-sight"]],"l":0},"528":{"t":["psychic","flying"],"b":[67,57,55,77,55,114],"m":[[1,"gust"],[1,"attract"],[4,"odor-sleuth"],[5,"confusion"],[10,"endeavor"],[15,"air-cutter"],[20,"imprison"],[25,"assurance"],[30,"amnesia"],[30,"psycho-cut"],[34,"zen-headbutt"],[38,"psyshock"],[43,"air-slash"],[45,"calm-mind"],[48,"psychic"],[55,"simple-beam"],[60,"future-sight"]],"l":0},"529":{"t":["ground"],"b":[60,85,40,30,45,68],"m":[[1,"mud-slap"],[1,"mud-sport"],[6,"rapid-spin"],[8,"hone-claws"],[12,"fury-swipes"],[16,"sand-tomb"],[20,"sandstorm"],[21,"bulldoze"],[26,"metal-claw"],[30,"crush-claw"],[34,"rock-slide"],[36,"swords-dance"],[39,"stomping-tantrum"],[43,"dig"],[48,"fissure"],[52,"earthquake"]],"l":0},"530":{"t":["ground","steel"],"b":[110,135,60,50,65,88],"m":[[1,"mud-slap"],[1,"mud-sport"],[6,"rapid-spin"],[8,"hone-claws"],[12,"fury-swipes"],[16,"sand-tomb"],[20,"sandstorm"],[20,"bulldoze"],[25,"metal-claw"],[29,"crush-claw"],[31,"horn-drill"],[33,"rock-slide"],[38,"smart-strike"],[40,"swords-dance"],[43,"stomping-tantrum"],[47,"iron-head"],[51,"dig"],[56,"earthquake"],[58,"fissure"]],"l":0},"531":{"t":["normal"],"b":[103,60,86,60,86,50],"m":[[1,"pound"],[1,"play-nice"],[5,"disarming-voice"],[9,"baby-doll-eyes"],[9,"refresh"],[12,"helping-hand"],[15,"hidden-power"],[16,"growl"],[19,"double-slap"],[21,"attract"],[23,"zen-headbutt"],[24,"life-dew"],[28,"secret-power"],[28,"after-you"],[33,"mega-punch"],[36,"simple-beam"],[37,"take-down"],[44,"heal-pulse"],[52,"double-edge"],[52,"entrainment"],[56,"misty-terrain"],[85,"last-resort"]],"l":0},"532":{"t":["fighting"],"b":[75,80,55,25,35,35],"m":[[1,"pound"],[1,"leer"],[5,"low-kick"],[8,"bide"],[10,"rock-throw"],[12,"focus-energy"],[15,"low-sweep"],[16,"bulk-up"],[20,"wake-up-slap"],[24,"rock-slide"],[28,"scary-face"],[29,"slam"],[34,"brick-break"],[50,"dynamic-punch"],[65,"stone-edge"],[85,"superpower"],[85,"focus-punch"]],"l":0},"533":{"t":["fighting"],"b":[85,105,85,40,50,40],"m":[[1,"pound"],[1,"leer"],[5,"low-kick"],[8,"bide"],[9,"rock-throw"],[12,"focus-energy"],[15,"low-sweep"],[16,"bulk-up"],[20,"wake-up-slap"],[24,"rock-slide"],[28,"slam"],[30,"scary-face"],[33,"brick-break"],[50,"dynamic-punch"],[65,"stone-edge"],[85,"superpower"],[85,"focus-punch"]],"l":0},"534":{"t":["fighting"],"b":[105,140,95,55,65,45],"m":[[1,"pound"],[1,"leer"],[6,"low-kick"],[8,"bide"],[10,"rock-throw"],[12,"focus-energy"],[15,"low-sweep"],[16,"bulk-up"],[20,"wake-up-slap"],[25,"rock-slide"],[29,"slam"],[30,"scary-face"],[33,"brick-break"],[50,"dynamic-punch"],[65,"stone-edge"],[85,"superpower"],[85,"focus-punch"]],"l":0},"535":{"t":["water"],"b":[50,50,40,50,40,64],"m":[[1,"growl"],[1,"echoed-voice"],[6,"bubble"],[11,"acid"],[15,"supersonic"],[19,"mud-shot"],[24,"round"],[29,"bubble-beam"],[32,"aqua-ring"],[33,"flail"],[37,"uproar"],[42,"scald"],[44,"rain-dance"],[46,"muddy-water"],[60,"hydro-pump"]],"l":0},"536":{"t":["water","ground"],"b":[75,65,55,65,55,69],"m":[[1,"growl"],[1,"echoed-voice"],[5,"bubble"],[10,"acid"],[15,"supersonic"],[19,"mud-shot"],[23,"bulldoze"],[28,"round"],[32,"bubble-beam"],[36,"flail"],[37,"aqua-ring"],[41,"scald"],[46,"uproar"],[50,"earth-power"],[54,"muddy-water"],[54,"rain-dance"],[65,"hydro-pump"]],"l":0},"537":{"t":["water","ground"],"b":[105,95,75,85,75,74],"m":[[1,"growl"],[1,"echoed-voice"],[5,"bubble"],[9,"acid"],[14,"supersonic"],[18,"mud-shot"],[22,"bulldoze"],[27,"round"],[32,"bubble-beam"],[36,"flail"],[39,"aqua-ring"],[40,"scald"],[45,"stomping-tantrum"],[50,"dig"],[54,"dive"],[58,"uproar"],[62,"rain-dance"],[63,"drain-punch"],[68,"earth-power"],[72,"liquidation"],[76,"earthquake"],[81,"hydro-pump"]],"l":0},"538":{"t":["fighting"],"b":[120,100,85,30,85,45],"m":[[1,"bind"],[1,"leer"],[1,"bide"],[1,"mat-block"],[5,"focus-energy"],[10,"circle-throw"],[15,"wide-guard"],[15,"low-sweep"],[21,"body-slam"],[25,"bulk-up"],[30,"brick-break"],[40,"seismic-toss"],[45,"endure"],[50,"reversal"],[70,"superpower"]],"l":0},"539":{"t":["fighting"],"b":[75,125,75,30,75,85],"m":[[1,"leer"],[1,"rock-smash"],[1,"bide"],[5,"focus-energy"],[10,"double-kick"],[15,"quick-guard"],[20,"low-sweep"],[25,"bulk-up"],[30,"retaliate"],[35,"brick-break"],[40,"counter"],[45,"endure"],[50,"reversal"],[70,"close-combat"]],"l":0},"540":{"t":["bug","grass"],"b":[45,53,70,40,60,42],"m":[[1,"tackle"],[1,"string-shot"],[8,"bug-bite"],[15,"razor-leaf"],[29,"endure"],[30,"giga-drain"],[31,"sticky-web"],[34,"skitter-smack"],[39,"seed-bomb"],[44,"lunge"],[48,"flail"],[63,"solar-beam"]],"l":0},"541":{"t":["bug","grass"],"b":[55,63,90,50,80,42],"m":[[1,"tackle"],[1,"string-shot"],[8,"bug-bite"],[15,"razor-leaf"],[20,"protect"],[29,"endure"],[30,"giga-drain"],[31,"sticky-web"],[34,"skitter-smack"],[38,"seed-bomb"],[43,"lunge"],[48,"flail"],[63,"solar-beam"]],"l":0},"542":{"t":["bug","grass"],"b":[75,103,80,70,80,92],"m":[[1,"tackle"],[1,"string-shot"],[6,"slash"],[10,"bug-bite"],[15,"razor-leaf"],[20,"protect"],[29,"endure"],[30,"skitter-smack"],[31,"sticky-web"],[32,"helping-hand"],[34,"seed-bomb"],[38,"lunge"],[43,"leaf-blade"],[43,"entrainment"],[46,"swords-dance"],[47,"flail"]],"l":0},"543":{"t":["bug","poison"],"b":[30,45,59,30,39,57],"m":[[1,"poison-sting"],[1,"defense-curl"],[6,"rollout"],[8,"protect"],[12,"pursuit"],[16,"poison-tail"],[16,"screech"],[21,"infestation"],[25,"struggle-bug"],[29,"bug-bite"],[32,"agility"],[34,"take-down"],[39,"pin-missile"],[40,"venom-drench"],[43,"poison-jab"],[47,"toxic"],[52,"double-edge"]],"l":0},"544":{"t":["bug","poison"],"b":[40,55,99,40,79,47],"m":[[1,"poison-sting"],[1,"defense-curl"],[6,"rollout"],[8,"protect"],[12,"pursuit"],[16,"poison-tail"],[16,"screech"],[21,"infestation"],[22,"iron-defense"],[26,"struggle-bug"],[30,"bug-bite"],[34,"pin-missile"],[38,"agility"],[39,"poison-jab"],[44,"take-down"],[48,"toxic"],[50,"venom-drench"],[52,"double-edge"]],"l":0},"545":{"t":["bug","poison"],"b":[60,100,89,55,69,112],"m":[[1,"poison-sting"],[1,"defense-curl"],[6,"rollout"],[8,"protect"],[12,"pursuit"],[16,"poison-tail"],[16,"screech"],[20,"infestation"],[22,"iron-defense"],[25,"struggle-bug"],[30,"baton-pass"],[30,"bug-bite"],[34,"pin-missile"],[38,"x-scissor"],[42,"agility"],[43,"poison-jab"],[48,"take-down"],[52,"toxic"],[56,"double-edge"],[58,"venom-drench"],[74,"megahorn"]],"l":0},"546":{"t":["grass","fairy"],"b":[40,27,60,37,50,66],"m":[[1,"absorb"],[1,"helping-hand"],[5,"fairy-wind"],[10,"stun-spore"],[15,"mega-drain"],[18,"growth"],[19,"razor-leaf"],[23,"grass-knot"],[27,"charm"],[28,"poison-powder"],[30,"leech-seed"],[33,"giga-drain"],[33,"cotton-spore"],[37,"dazzling-gleam"],[39,"sunny-day"],[41,"energy-ball"],[42,"endeavor"],[45,"cotton-guard"],[56,"solar-beam"]],"l":0},"547":{"t":["grass","fairy"],"b":[60,67,85,77,75,116],"m":[[1,"absorb"],[1,"helping-hand"],[5,"fairy-wind"],[9,"stun-spore"],[14,"gust"],[18,"growth"],[19,"mega-drain"],[23,"razor-leaf"],[27,"grass-knot"],[27,"charm"],[28,"tailwind"],[30,"leech-seed"],[32,"poison-powder"],[33,"cotton-spore"],[37,"giga-drain"],[39,"sunny-day"],[41,"dazzling-gleam"],[42,"endeavor"],[45,"energy-ball"],[45,"cotton-guard"],[50,"moonblast"],[65,"hurricane"],[85,"solar-beam"]],"l":0},"548":{"t":["grass"],"b":[45,35,50,70,50,30],"m":[[1,"absorb"],[1,"growth"],[3,"helping-hand"],[6,"stun-spore"],[10,"mega-drain"],[12,"charm"],[12,"aromatherapy"],[15,"magical-leaf"],[20,"sleep-powder"],[24,"leech-seed"],[25,"giga-drain"],[27,"after-you"],[30,"energy-ball"],[33,"synthesis"],[36,"sunny-day"],[39,"entrainment"],[50,"leaf-storm"]],"l":0},"549":{"t":["grass"],"b":[70,60,75,110,75,90],"m":[[1,"absorb"],[1,"growth"],[3,"helping-hand"],[6,"magical-leaf"],[10,"teeter-dance"],[11,"stun-spore"],[12,"charm"],[12,"aromatherapy"],[18,"sleep-powder"],[22,"giga-drain"],[24,"leech-seed"],[27,"after-you"],[28,"quiver-dance"],[30,"energy-ball"],[33,"synthesis"],[36,"sunny-day"],[39,"entrainment"],[50,"petal-dance"],[70,"leaf-storm"]],"l":0},"550":{"t":["water"],"b":[70,92,65,80,55,98],"m":[[1,"tail-whip"],[1,"water-gun"],[5,"uproar"],[10,"flail"],[14,"aqua-jet"],[18,"chilling-water"],[20,"scary-face"],[23,"water-pulse"],[28,"flip-turn"],[28,"soak"],[32,"bite"],[36,"waterfall"],[40,"final-gambit"],[41,"crunch"],[46,"take-down"],[56,"wave-crash"],[76,"thrash"],[85,"head-smash"]],"l":0},"551":{"t":["ground","dark"],"b":[50,72,35,35,35,65],"m":[[1,"leer"],[1,"power-trip"],[3,"sand-attack"],[5,"rage"],[6,"hone-claws"],[10,"sand-tomb"],[12,"scary-face"],[15,"bite"],[18,"torment"],[19,"bulldoze"],[22,"embargo"],[23,"dig"],[24,"swagger"],[28,"crunch"],[30,"sandstorm"],[33,"foul-play"],[53,"earthquake"],[73,"thrash"]],"l":0},"552":{"t":["ground","dark"],"b":[60,82,45,45,45,74],"m":[[1,"leer"],[1,"power-trip"],[3,"sand-attack"],[5,"rage"],[6,"hone-claws"],[9,"sand-tomb"],[12,"scary-face"],[15,"bite"],[18,"torment"],[20,"bulldoze"],[22,"embargo"],[24,"knock-off"],[24,"swagger"],[28,"dig"],[32,"sandstorm"],[33,"crunch"],[38,"foul-play"],[55,"earthquake"],[75,"thrash"]],"l":0},"553":{"t":["ground","dark"],"b":[95,117,80,65,70,92],"m":[[1,"leer"],[1,"power-trip"],[3,"sand-attack"],[6,"rage"],[6,"hone-claws"],[10,"sand-tomb"],[12,"scary-face"],[15,"bite"],[18,"torment"],[20,"bulldoze"],[22,"embargo"],[24,"swagger"],[25,"knock-off"],[29,"dig"],[32,"sandstorm"],[33,"crunch"],[38,"foul-play"],[55,"earthquake"],[75,"thrash"],[85,"outrage"]],"l":0},"554":{"t":["fire"],"b":[70,90,45,15,45,50],"m":[[1,"ember"],[4,"taunt"],[6,"tackle"],[11,"rollout"],[15,"bite"],[16,"work-up"],[19,"incinerate"],[24,"flame-charge"],[29,"facade"],[33,"fire-fang"],[36,"belly-drum"],[37,"fire-punch"],[48,"flare-blitz"],[68,"thrash"],[85,"superpower"]],"l":0},"555":{"t":["fire"],"b":[105,140,55,30,55,95],"m":[[1,"ember"],[4,"taunt"],[5,"tackle"],[10,"rollout"],[15,"bite"],[16,"work-up"],[17,"swagger"],[19,"incinerate"],[23,"flame-charge"],[28,"facade"],[33,"fire-fang"],[37,"fire-punch"],[38,"belly-drum"],[48,"hammer-arm"],[68,"flare-blitz"],[85,"thrash"],[89,"superpower"]],"l":0},"556":{"t":["grass"],"b":[75,86,67,106,67,60],"m":[[1,"absorb"],[1,"ingrain"],[1,"after-you"],[1,"spiky-shield"],[4,"growth"],[5,"peck"],[9,"mega-drain"],[12,"leech-seed"],[15,"grass-knot"],[20,"sucker-punch"],[24,"pin-missile"],[28,"sweet-scent"],[29,"needle-arm"],[32,"synthesis"],[34,"giga-drain"],[40,"cotton-spore"],[44,"sunny-day"],[44,"energy-ball"],[52,"acupressure"],[60,"cotton-guard"],[64,"solar-beam"],[84,"leaf-storm"]],"l":0},"557":{"t":["bug","rock"],"b":[50,65,85,35,35,55],"m":[[1,"sand-attack"],[1,"fury-cutter"],[4,"withdraw"],[8,"smack-down"],[12,"bug-bite"],[17,"feint-attack"],[22,"rock-tomb"],[26,"flail"],[28,"stealth-rock"],[30,"slash"],[35,"rock-slide"],[40,"rock-blast"],[40,"rock-polish"],[44,"x-scissor"],[44,"shell-smash"],[56,"rock-wrecker"]],"l":0},"558":{"t":["bug","rock"],"b":[70,105,125,65,75,45],"m":[[1,"sand-attack"],[1,"fury-cutter"],[4,"withdraw"],[8,"smack-down"],[12,"bug-bite"],[16,"feint-attack"],[21,"rock-tomb"],[26,"flail"],[28,"stealth-rock"],[30,"slash"],[34,"rock-slide"],[39,"rock-blast"],[44,"x-scissor"],[44,"rock-polish"],[50,"shell-smash"],[58,"rock-wrecker"]],"l":0},"559":{"t":["dark","fighting"],"b":[50,75,70,35,70,48],"m":[[1,"leer"],[1,"low-kick"],[6,"payback"],[11,"headbutt"],[12,"sand-attack"],[15,"feint-attack"],[19,"knock-off"],[20,"torment"],[20,"protect"],[24,"low-sweep"],[28,"scary-face"],[29,"beat-up"],[33,"drain-punch"],[36,"swagger"],[37,"lash-out"],[42,"throat-chop"],[47,"rock-climb"],[51,"foul-play"],[65,"high-jump-kick"],[85,"focus-punch"],[85,"head-smash"]],"l":0},"560":{"t":["dark","fighting"],"b":[65,90,115,45,115,58],"m":[[1,"leer"],[1,"low-kick"],[5,"payback"],[10,"headbutt"],[12,"sand-attack"],[15,"feint-attack"],[19,"knock-off"],[20,"torment"],[20,"protect"],[23,"low-sweep"],[28,"beat-up"],[28,"scary-face"],[33,"drain-punch"],[36,"swagger"],[37,"lash-out"],[41,"throat-chop"],[46,"rock-climb"],[51,"foul-play"],[65,"high-jump-kick"],[85,"focus-punch"],[85,"head-smash"]],"l":0},"561":{"t":["psychic","flying"],"b":[72,58,80,103,80,97],"m":[[1,"gust"],[1,"miracle-eye"],[5,"confusion"],[5,"gravity"],[10,"hypnosis"],[15,"air-cutter"],[20,"psybeam"],[25,"whirlwind"],[30,"cosmic-power"],[30,"psyshock"],[34,"mirror-move"],[35,"air-slash"],[40,"psychic"],[45,"tailwind"],[50,"light-screen"],[50,"reflect"],[60,"sky-attack"],[60,"skill-swap"],[80,"future-sight"],[85,"synchronoise"]],"l":0},"562":{"t":["ghost"],"b":[38,30,85,55,65,30],"m":[[1,"protect"],[1,"astonish"],[4,"haze"],[8,"night-shade"],[12,"disable"],[16,"will-o-wisp"],[20,"crafty-shield"],[24,"hex"],[28,"mean-look"],[32,"grudge"],[36,"curse"],[40,"shadow-ball"],[45,"dark-pulse"],[48,"guard-split"],[48,"power-split"],[52,"destiny-bond"]],"l":0},"563":{"t":["ghost"],"b":[58,50,145,95,105,30],"m":[[1,"protect"],[1,"astonish"],[4,"haze"],[8,"night-shade"],[12,"disable"],[13,"shadow-claw"],[17,"will-o-wisp"],[20,"crafty-shield"],[24,"hex"],[28,"mean-look"],[32,"grudge"],[34,"scary-face"],[38,"curse"],[44,"shadow-ball"],[50,"dark-pulse"],[56,"guard-split"],[56,"power-split"],[62,"destiny-bond"]],"l":0},"564":{"t":["water","rock"],"b":[54,78,103,53,45,22],"m":[[1,"water-gun"],[1,"withdraw"],[1,"bide"],[3,"protect"],[6,"rollout"],[11,"aqua-jet"],[15,"smack-down"],[18,"wide-guard"],[19,"bite"],[24,"rock-tomb"],[29,"brine"],[30,"curse"],[33,"rock-slide"],[33,"iron-defense"],[37,"crunch"],[39,"rain-dance"],[42,"rock-blast"],[45,"shell-smash"],[47,"waterfall"],[51,"aqua-tail"],[56,"stone-edge"]],"l":0},"565":{"t":["water","rock"],"b":[74,108,133,83,65,32],"m":[[1,"water-gun"],[1,"withdraw"],[1,"bide"],[3,"protect"],[5,"rollout"],[10,"aqua-jet"],[15,"smack-down"],[18,"wide-guard"],[19,"bite"],[23,"rock-tomb"],[28,"brine"],[30,"curse"],[33,"rock-slide"],[33,"iron-defense"],[37,"crunch"],[41,"rain-dance"],[41,"rock-blast"],[46,"waterfall"],[51,"aqua-tail"],[51,"shell-smash"],[56,"stone-edge"]],"l":0},"566":{"t":["rock","flying"],"b":[55,112,45,74,45,70],"m":[[1,"leer"],[1,"quick-attack"],[5,"rock-throw"],[8,"double-team"],[9,"wing-attack"],[14,"dragon-breath"],[18,"quick-guard"],[19,"rock-tomb"],[23,"u-turn"],[27,"rock-slide"],[27,"scary-face"],[32,"rock-blast"],[33,"agility"],[36,"tailwind"],[37,"crunch"],[41,"dragon-claw"],[45,"endeavor"],[45,"bounce"],[65,"stone-edge"],[85,"thrash"]],"l":0},"567":{"t":["rock","flying"],"b":[75,140,65,112,65,110],"m":[[1,"leer"],[1,"quick-attack"],[6,"rock-throw"],[8,"double-team"],[10,"wing-attack"],[14,"dragon-breath"],[18,"quick-guard"],[19,"rock-tomb"],[24,"u-turn"],[27,"scary-face"],[28,"rock-slide"],[32,"rock-blast"],[33,"agility"],[36,"tailwind"],[37,"crunch"],[42,"dragon-claw"],[46,"bounce"],[51,"fly"],[51,"endeavor"],[65,"stone-edge"],[85,"thrash"]],"l":0},"568":{"t":["poison"],"b":[50,50,62,40,62,65],"m":[[1,"pound"],[3,"recycle"],[6,"poison-gas"],[9,"amnesia"],[11,"acid-spray"],[15,"clear-smog"],[15,"toxic-spikes"],[19,"double-slap"],[21,"stockpile"],[21,"swallow"],[24,"venoshock"],[29,"take-down"],[33,"sludge-bomb"],[37,"pain-split"],[38,"toxic"],[47,"gunk-shot"],[85,"belch"],[85,"explosion"]],"l":0},"569":{"t":["poison"],"b":[80,95,82,60,82,75],"m":[[1,"pound"],[3,"recycle"],[5,"poison-gas"],[9,"amnesia"],[10,"acid-spray"],[15,"clear-smog"],[15,"toxic-spikes"],[19,"double-slap"],[21,"stockpile"],[21,"swallow"],[24,"venoshock"],[29,"body-slam"],[33,"take-down"],[37,"sludge-bomb"],[39,"pain-split"],[42,"cross-poison"],[47,"toxic"],[51,"gunk-shot"],[85,"belch"],[85,"explosion"]],"l":0},"570":{"t":["dark"],"b":[40,65,40,80,40,65],"m":[[1,"scratch"],[1,"leer"],[4,"torment"],[5,"pursuit"],[8,"hone-claws"],[12,"fury-swipes"],[16,"scary-face"],[17,"payback"],[20,"taunt"],[21,"snarl"],[28,"fake-tears"],[30,"lash-out"],[32,"agility"],[35,"dark-pulse"],[36,"imprison"],[40,"night-daze"],[41,"embargo"],[44,"nasty-plot"],[45,"punishment"]],"l":0},"571":{"t":["dark"],"b":[60,105,60,120,60,105],"m":[[1,"scratch"],[1,"leer"],[4,"torment"],[5,"pursuit"],[8,"hone-claws"],[12,"fury-swipes"],[16,"scary-face"],[17,"payback"],[20,"taunt"],[22,"snarl"],[26,"knock-off"],[28,"fake-tears"],[30,"night-slash"],[34,"agility"],[35,"lash-out"],[40,"imprison"],[40,"dark-pulse"],[41,"embargo"],[45,"punishment"],[46,"night-daze"],[52,"nasty-plot"]],"l":0},"572":{"t":["normal"],"b":[55,50,40,40,40,75],"m":[[1,"pound"],[1,"baby-doll-eyes"],[3,"growl"],[4,"helping-hand"],[12,"sing"],[16,"double-slap"],[16,"charm"],[20,"super-fang"],[24,"encore"],[25,"swift"],[28,"after-you"],[30,"facade"],[34,"wake-up-slap"],[36,"tickle"],[38,"tail-slap"],[39,"captivate"],[43,"slam"],[48,"take-down"],[85,"last-resort"]],"l":0},"573":{"t":["normal"],"b":[75,95,60,65,60,115],"m":[[1,"pound"],[1,"baby-doll-eyes"],[3,"growl"],[4,"helping-hand"],[12,"sing"],[16,"charm"],[17,"double-slap"],[21,"super-fang"],[24,"encore"],[28,"after-you"],[30,"facade"],[35,"wake-up-slap"],[36,"tickle"],[39,"captivate"],[40,"tail-slap"],[44,"slam"],[48,"take-down"],[65,"double-edge"],[85,"last-resort"]],"l":0},"574":{"t":["psychic"],"b":[45,30,50,55,65,45],"m":[[1,"pound"],[4,"play-nice"],[5,"confusion"],[8,"tickle"],[12,"psybeam"],[16,"charm"],[17,"double-slap"],[19,"embargo"],[21,"psyshock"],[25,"feint-attack"],[28,"fake-tears"],[30,"hypnosis"],[33,"psych-up"],[33,"heal-block"],[36,"psychic"],[40,"flatter"],[40,"telekinesis"],[48,"magic-room"],[56,"future-sight"]],"l":0},"575":{"t":["psychic"],"b":[60,45,70,75,85,55],"m":[[1,"pound"],[4,"play-nice"],[5,"confusion"],[8,"tickle"],[12,"psybeam"],[16,"charm"],[17,"double-slap"],[19,"embargo"],[22,"psyshock"],[26,"feint-attack"],[28,"fake-tears"],[31,"hypnosis"],[33,"heal-block"],[35,"psych-up"],[36,"psychic"],[40,"telekinesis"],[46,"flatter"],[56,"future-sight"],[58,"magic-room"]],"l":0},"576":{"t":["psychic"],"b":[70,55,95,95,110,65],"m":[[1,"pound"],[4,"play-nice"],[6,"confusion"],[8,"tickle"],[12,"psybeam"],[16,"charm"],[17,"double-slap"],[19,"embargo"],[22,"psyshock"],[26,"feint-attack"],[28,"fake-tears"],[30,"hypnosis"],[33,"heal-block"],[35,"psych-up"],[40,"psychic"],[40,"telekinesis"],[48,"flatter"],[60,"future-sight"],[64,"magic-room"]],"l":0},"577":{"t":["psychic"],"b":[45,30,40,105,50,20],"m":[[1,"confusion"],[1,"protect"],[4,"recover"],[7,"rollout"],[8,"endeavor"],[10,"snatch"],[12,"psybeam"],[16,"hidden-power"],[16,"charm"],[21,"psyshock"],[24,"light-screen"],[24,"reflect"],[28,"ally-switch"],[33,"pain-split"],[36,"psychic"],[40,"skill-swap"],[46,"heal-block"],[48,"wonder-room"],[56,"future-sight"]],"l":0},"578":{"t":["psychic"],"b":[65,40,50,125,60,30],"m":[[1,"confusion"],[1,"protect"],[4,"recover"],[7,"rollout"],[8,"endeavor"],[10,"snatch"],[12,"psybeam"],[16,"charm"],[16,"hidden-power"],[20,"psyshock"],[24,"light-screen"],[24,"reflect"],[28,"ally-switch"],[35,"pain-split"],[40,"psychic"],[46,"skill-swap"],[46,"heal-block"],[58,"wonder-room"],[60,"future-sight"]],"l":0},"579":{"t":["psychic"],"b":[110,65,75,125,85,30],"m":[[1,"confusion"],[1,"protect"],[4,"recover"],[7,"rollout"],[8,"endeavor"],[10,"snatch"],[12,"psybeam"],[16,"charm"],[17,"hidden-power"],[21,"psyshock"],[24,"light-screen"],[24,"reflect"],[28,"ally-switch"],[35,"pain-split"],[40,"psychic"],[45,"dizzy-punch"],[46,"heal-block"],[48,"skill-swap"],[60,"future-sight"],[64,"wonder-room"],[68,"hammer-arm"]],"l":0},"580":{"t":["water","flying"],"b":[62,44,50,44,50,55],"m":[[1,"water-gun"],[3,"water-sport"],[6,"defog"],[9,"wing-attack"],[13,"water-pulse"],[19,"bubble-beam"],[21,"feather-dance"],[24,"aqua-ring"],[27,"air-slash"],[30,"roost"],[31,"dive"],[34,"rain-dance"],[37,"tailwind"],[45,"liquidation"],[50,"surf"],[65,"hurricane"],[85,"brave-bird"]],"l":0},"581":{"t":["water","flying"],"b":[75,87,63,87,63,98],"m":[[1,"water-gun"],[3,"water-sport"],[6,"defog"],[9,"wing-attack"],[13,"water-pulse"],[19,"bubble-beam"],[21,"feather-dance"],[24,"aqua-ring"],[27,"air-slash"],[30,"roost"],[32,"dive"],[34,"rain-dance"],[40,"tailwind"],[45,"liquidation"],[49,"surf"],[65,"hurricane"],[69,"hydro-pump"],[85,"brave-bird"]],"l":0},"582":{"t":["ice"],"b":[36,50,50,65,60,44],"m":[[1,"harden"],[1,"astonish"],[4,"taunt"],[8,"mist"],[12,"icy-wind"],[17,"frost-breath"],[20,"hail"],[26,"mirror-shot"],[30,"uproar"],[32,"acid-armor"],[36,"mirror-coat"],[40,"ice-beam"],[48,"sheer-cold"],[60,"blizzard"]],"l":0},"583":{"t":["ice"],"b":[51,65,65,80,75,59],"m":[[1,"harden"],[1,"astonish"],[4,"taunt"],[8,"mist"],[12,"icy-wind"],[17,"frost-breath"],[20,"hail"],[24,"icicle-spear"],[28,"mirror-shot"],[32,"acid-armor"],[33,"uproar"],[38,"mirror-coat"],[44,"ice-beam"],[56,"sheer-cold"],[64,"blizzard"]],"l":0},"584":{"t":["ice"],"b":[71,95,85,110,95,79],"m":[[1,"harden"],[1,"astonish"],[4,"taunt"],[8,"mist"],[12,"icy-wind"],[17,"frost-breath"],[20,"hail"],[24,"icicle-spear"],[28,"mirror-shot"],[32,"uproar"],[32,"acid-armor"],[38,"mirror-coat"],[44,"ice-beam"],[60,"sheer-cold"],[64,"blizzard"]],"l":0},"585":{"t":["normal","grass"],"b":[60,60,50,40,50,75],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"trailblaze"],[20,"grassy-glide"],[25,"feint-attack"],[28,"aromatherapy"],[29,"bullet-seed"],[32,"charm"],[33,"take-down"],[38,"zen-headbutt"],[41,"nature-power"],[43,"seed-bomb"],[50,"jump-kick"],[70,"double-edge"],[85,"leaf-storm"]],"l":0},"586":{"t":["normal","grass"],"b":[80,100,70,60,70,95],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"cut"],[19,"trailblaze"],[24,"grassy-glide"],[28,"aromatherapy"],[29,"feint-attack"],[33,"horn-leech"],[36,"charm"],[37,"bullet-seed"],[41,"nature-power"],[42,"take-down"],[47,"zen-headbutt"],[51,"seed-bomb"],[55,"petal-blizzard"],[65,"jump-kick"],[85,"double-edge"]],"l":0},"587":{"t":["electric","flying"],"b":[55,75,60,75,60,103],"m":[[1,"tail-whip"],[1,"nuzzle"],[5,"double-team"],[10,"quick-attack"],[15,"thunder-shock"],[19,"charge-beam"],[20,"charge"],[23,"electroweb"],[28,"aerial-ace"],[33,"electro-ball"],[35,"encore"],[37,"pursuit"],[41,"shock-wave"],[45,"light-screen"],[46,"spark"],[50,"air-slash"],[54,"volt-switch"],[55,"agility"],[59,"thunderbolt"],[65,"thunder"]],"l":0},"588":{"t":["bug"],"b":[50,75,45,40,45,60],"m":[[1,"leer"],[1,"peck"],[5,"fury-cutter"],[8,"endure"],[12,"false-swipe"],[17,"acid-spray"],[21,"fury-attack"],[25,"headbutt"],[28,"scary-face"],[30,"flail"],[34,"x-scissor"],[36,"swords-dance"],[40,"take-down"],[60,"double-edge"],[80,"megahorn"]],"l":0},"589":{"t":["bug","steel"],"b":[70,135,105,60,105,20],"m":[[1,"leer"],[1,"peck"],[5,"fury-cutter"],[8,"quick-guard"],[8,"endure"],[12,"false-swipe"],[17,"twineedle"],[21,"acid-spray"],[25,"fury-attack"],[28,"iron-defense"],[28,"scary-face"],[30,"headbutt"],[35,"reversal"],[36,"swords-dance"],[39,"flail"],[43,"smart-strike"],[48,"x-scissor"],[52,"metal-burst"],[53,"iron-head"],[57,"take-down"],[61,"giga-impact"],[68,"double-edge"],[85,"megahorn"]],"l":0},"590":{"t":["grass","poison"],"b":[69,55,45,55,55,15],"m":[[1,"absorb"],[4,"growth"],[5,"astonish"],[9,"stun-spore"],[12,"bide"],[14,"mega-drain"],[16,"synthesis"],[19,"magical-leaf"],[23,"venoshock"],[24,"sweet-scent"],[27,"feint-attack"],[32,"giga-drain"],[32,"ingrain"],[37,"bullet-seed"],[40,"rage-powder"],[41,"seed-bomb"],[45,"toxic"],[50,"sludge-bomb"],[55,"spore"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"591":{"t":["grass","poison"],"b":[114,85,70,85,80,30],"m":[[1,"absorb"],[4,"growth"],[6,"astonish"],[10,"stun-spore"],[12,"bide"],[14,"mega-drain"],[16,"synthesis"],[19,"magical-leaf"],[24,"sweet-scent"],[24,"venoshock"],[28,"feint-attack"],[32,"giga-drain"],[32,"ingrain"],[37,"bullet-seed"],[42,"rage-powder"],[42,"seed-bomb"],[46,"toxic"],[50,"sludge-bomb"],[55,"spore"],[65,"solar-beam"],[85,"leaf-storm"]],"l":0},"592":{"t":["water","ghost"],"b":[55,40,50,65,85,40],"m":[[1,"absorb"],[1,"water-sport"],[6,"water-gun"],[11,"poison-sting"],[15,"night-shade"],[16,"rain-dance"],[19,"water-pulse"],[24,"bubble-beam"],[28,"recover"],[29,"hex"],[33,"scald"],[37,"shadow-ball"],[44,"destiny-bond"],[52,"hydro-pump"],[55,"wring-out"],[72,"water-spout"]],"l":0},"593":{"t":["water","ghost"],"b":[100,60,70,85,105,60],"m":[[1,"absorb"],[1,"water-sport"],[5,"water-gun"],[10,"poison-sting"],[15,"night-shade"],[16,"rain-dance"],[19,"water-pulse"],[23,"bubble-beam"],[28,"hex"],[28,"recover"],[33,"scald"],[37,"shadow-ball"],[48,"destiny-bond"],[52,"hydro-pump"],[55,"wring-out"],[72,"water-spout"]],"l":0},"594":{"t":["water"],"b":[165,75,80,40,45,65],"m":[[1,"pound"],[1,"play-nice"],[1,"water-sport"],[5,"aqua-ring"],[9,"aqua-jet"],[13,"helping-hand"],[13,"wide-guard"],[13,"double-slap"],[17,"heal-pulse"],[18,"flip-turn"],[21,"protect"],[29,"healing-wish"],[29,"wake-up-slap"],[33,"waterfall"],[33,"soak"],[37,"wish"],[45,"safeguard"],[45,"liquidation"]],"l":0},"595":{"t":["bug","electric"],"b":[50,47,50,57,50,65],"m":[[1,"absorb"],[1,"spider-web"],[6,"fury-cutter"],[10,"leech-life"],[12,"string-shot"],[14,"electroweb"],[19,"thunder-wave"],[23,"electro-ball"],[24,"agility"],[28,"sucker-punch"],[33,"volt-switch"],[38,"slash"],[40,"screech"],[42,"signal-beam"],[44,"gastro-acid"],[46,"discharge"],[51,"thunderbolt"],[56,"bug-buzz"],[65,"thunder"]],"l":0},"596":{"t":["bug","electric"],"b":[70,77,60,97,60,108],"m":[[1,"absorb"],[1,"spider-web"],[6,"fury-cutter"],[10,"leech-life"],[12,"string-shot"],[14,"electroweb"],[19,"thunder-wave"],[24,"electro-ball"],[24,"agility"],[28,"sucker-punch"],[32,"volt-switch"],[36,"sticky-web"],[37,"slash"],[42,"signal-beam"],[44,"screech"],[46,"discharge"],[50,"gastro-acid"],[50,"thunderbolt"],[56,"bug-buzz"],[65,"thunder"]],"l":0},"597":{"t":["grass","steel"],"b":[44,50,91,24,86,10],"m":[[1,"tackle"],[1,"harden"],[6,"metal-claw"],[11,"rollout"],[15,"pin-missile"],[15,"ingrain"],[25,"iron-head"],[30,"giga-drain"],[35,"bullet-seed"],[35,"iron-defense"],[39,"seed-bomb"],[41,"curse"],[45,"gyro-ball"],[50,"payback"],[85,"self-destruct"],[85,"explosion"]],"l":0},"598":{"t":["grass","steel"],"b":[74,94,131,54,116,20],"m":[[1,"tackle"],[1,"harden"],[5,"metal-claw"],[10,"rollout"],[15,"ingrain"],[15,"pin-missile"],[25,"iron-head"],[30,"giga-drain"],[35,"iron-defense"],[35,"bullet-seed"],[40,"seed-bomb"],[43,"curse"],[47,"payback"],[51,"gyro-ball"],[69,"power-whip"],[85,"self-destruct"],[85,"explosion"]],"l":0},"599":{"t":["steel"],"b":[40,55,70,45,60,30],"m":[[1,"thunder-shock"],[5,"vice-grip"],[8,"charge"],[12,"charge-beam"],[16,"metal-sound"],[20,"autotomize"],[24,"discharge"],[28,"screech"],[30,"flash-cannon"],[36,"lock-on"],[40,"shift-gear"],[48,"hyper-beam"],[65,"gear-grind"],[85,"zap-cannon"]],"l":0},"600":{"t":["steel"],"b":[60,80,95,70,85,50],"m":[[1,"thunder-shock"],[6,"vice-grip"],[8,"charge"],[12,"charge-beam"],[16,"metal-sound"],[20,"autotomize"],[24,"discharge"],[28,"screech"],[30,"flash-cannon"],[36,"lock-on"],[42,"shift-gear"],[50,"hyper-beam"],[65,"gear-grind"],[85,"zap-cannon"]],"l":0},"601":{"t":["steel"],"b":[60,100,115,70,85,90],"m":[[1,"thunder-shock"],[6,"vice-grip"],[8,"charge"],[12,"charge-beam"],[16,"metal-sound"],[20,"autotomize"],[24,"discharge"],[28,"screech"],[30,"flash-cannon"],[36,"lock-on"],[42,"shift-gear"],[49,"magnetic-flux"],[50,"hyper-beam"],[64,"electric-terrain"],[65,"gear-grind"],[85,"zap-cannon"]],"l":0},"602":{"t":["electric"],"b":[35,55,40,45,40,60],"m":[[1,"tackle"],[5,"charge-beam"],[10,"spark"],[14,"thunder-wave"]],"l":0},"603":{"t":["electric"],"b":[65,85,70,75,70,40],"m":[[1,"tackle"],[5,"charge-beam"],[10,"spark"],[15,"thunder-wave"],[19,"acid"],[29,"discharge"],[39,"crunch"],[44,"thunderbolt"],[54,"coil"],[59,"wild-charge"],[64,"gastro-acid"],[65,"thunder"],[85,"zap-cannon"],[90,"thrash"]],"l":0},"604":{"t":["electric"],"b":[85,115,80,105,80,50],"m":[[1,"tackle"],[5,"charge-beam"],[9,"spark"],[14,"thunder-wave"],[19,"wild-charge"],[23,"acid"],[39,"crunch"],[54,"coil"],[59,"thunder"],[64,"gastro-acid"],[79,"zap-cannon"],[85,"thrash"]],"l":0},"605":{"t":["psychic"],"b":[55,55,55,85,55,30],"m":[[1,"growl"],[1,"confusion"],[6,"imprison"],[8,"heal-block"],[11,"miracle-eye"],[12,"teleport"],[18,"psybeam"],[22,"hidden-power"],[24,"guard-split"],[24,"power-split"],[29,"simple-beam"],[30,"headbutt"],[35,"psyshock"],[36,"psych-up"],[43,"recover"],[48,"calm-mind"],[50,"psychic"],[54,"wonder-room"],[85,"synchronoise"]],"l":0},"606":{"t":["psychic"],"b":[75,75,75,125,95,40],"m":[[1,"growl"],[1,"confusion"],[6,"imprison"],[8,"heal-block"],[11,"miracle-eye"],[12,"teleport"],[18,"psybeam"],[23,"hidden-power"],[24,"guard-split"],[24,"power-split"],[29,"simple-beam"],[30,"headbutt"],[34,"psyshock"],[36,"psych-up"],[45,"recover"],[50,"psychic"],[52,"calm-mind"],[60,"wonder-room"],[70,"future-sight"],[85,"synchronoise"]],"l":0},"607":{"t":["ghost","fire"],"b":[50,30,55,65,55,20],"m":[[1,"astonish"],[5,"smog"],[8,"minimize"],[10,"ember"],[15,"confuse-ray"],[19,"incinerate"],[23,"hex"],[28,"flame-burst"],[32,"will-o-wisp"],[32,"curse"],[36,"night-shade"],[41,"mystical-fire"],[44,"imprison"],[46,"shadow-ball"],[48,"pain-split"],[56,"inferno"],[56,"memento"],[76,"overheat"]],"l":0},"608":{"t":["ghost","fire"],"b":[60,40,60,95,60,55],"m":[[1,"astonish"],[5,"smog"],[8,"minimize"],[9,"ember"],[14,"confuse-ray"],[18,"incinerate"],[22,"hex"],[27,"flame-burst"],[32,"will-o-wisp"],[32,"curse"],[36,"night-shade"],[40,"mystical-fire"],[45,"shadow-ball"],[46,"imprison"],[52,"pain-split"],[56,"inferno"],[64,"memento"],[76,"overheat"]],"l":0},"609":{"t":["ghost","fire"],"b":[60,55,90,145,90,80],"m":[[1,"astonish"],[5,"smog"],[8,"minimize"],[9,"ember"],[14,"confuse-ray"],[19,"night-shade"],[23,"incinerate"],[27,"hex"],[32,"curse"],[32,"flame-burst"],[37,"will-o-wisp"],[41,"mystical-fire"],[45,"shadow-ball"],[46,"imprison"],[50,"inferno"],[52,"pain-split"],[64,"memento"],[70,"overheat"]],"l":0},"610":{"t":["dragon"],"b":[46,87,60,30,40,57],"m":[[1,"scratch"],[1,"leer"],[6,"bite"],[10,"dragon-rage"],[12,"taunt"],[15,"dragon-tail"],[20,"slash"],[21,"scary-face"],[25,"dragon-claw"],[27,"dragon-dance"],[29,"crunch"],[33,"focus-energy"],[33,"laser-focus"],[39,"swords-dance"],[44,"giga-impact"],[45,"guillotine"],[64,"outrage"]],"l":0},"611":{"t":["dragon"],"b":[66,117,70,40,50,67],"m":[[1,"scratch"],[1,"leer"],[6,"bite"],[11,"dragon-rage"],[12,"taunt"],[15,"dragon-tail"],[19,"slash"],[21,"scary-face"],[24,"dragon-claw"],[27,"dragon-dance"],[29,"crunch"],[33,"focus-energy"],[33,"laser-focus"],[41,"swords-dance"],[44,"giga-impact"],[51,"guillotine"],[64,"outrage"]],"l":0},"612":{"t":["dragon"],"b":[76,147,90,60,70,97],"m":[[1,"scratch"],[1,"leer"],[5,"bite"],[10,"dragon-rage"],[12,"taunt"],[15,"dragon-tail"],[19,"slash"],[21,"scary-face"],[23,"dragon-claw"],[27,"dragon-dance"],[28,"crunch"],[33,"focus-energy"],[33,"laser-focus"],[41,"swords-dance"],[44,"giga-impact"],[53,"guillotine"],[64,"outrage"]],"l":0},"613":{"t":["ice"],"b":[55,70,40,60,40,40],"m":[[1,"growl"],[1,"powder-snow"],[3,"endure"],[6,"fury-swipes"],[9,"bide"],[10,"icy-wind"],[12,"play-nice"],[15,"brine"],[20,"avalanche"],[24,"ice-fang"],[27,"charm"],[28,"slash"],[30,"snowscape"],[30,"hail"],[33,"flail"],[36,"rest"],[38,"ice-punch"],[42,"icicle-spear"],[42,"sheer-cold"],[50,"blizzard"],[70,"thrash"]],"l":0},"614":{"t":["ice"],"b":[95,130,80,70,80,50],"m":[[1,"growl"],[1,"powder-snow"],[3,"endure"],[6,"fury-swipes"],[9,"bide"],[10,"icy-wind"],[12,"play-nice"],[15,"brine"],[20,"avalanche"],[25,"ice-fang"],[27,"swagger"],[27,"charm"],[29,"slash"],[30,"snowscape"],[30,"hail"],[34,"flail"],[36,"rest"],[39,"ice-punch"],[43,"icicle-spear"],[46,"sheer-cold"],[47,"icicle-crash"],[55,"thrash"],[75,"superpower"]],"l":0},"615":{"t":["ice"],"b":[80,50,50,95,135,105],"m":[[1,"bind"],[1,"sharpen"],[6,"ice-shard"],[11,"confuse-ray"],[12,"laser-focus"],[15,"rapid-spin"],[16,"mist"],[16,"haze"],[20,"icy-wind"],[25,"frost-breath"],[29,"ancient-power"],[33,"aurora-beam"],[38,"slash"],[40,"light-screen"],[40,"reflect"],[43,"night-slash"],[44,"recover"],[47,"freeze-dry"],[51,"ice-beam"],[52,"acid-armor"],[60,"sheer-cold"],[65,"blizzard"],[85,"solar-beam"]],"l":0},"616":{"t":["bug"],"b":[50,40,85,40,65,25],"m":[[1,"absorb"],[1,"protect"],[6,"leech-life"],[8,"curse"],[8,"bide"],[11,"acid"],[15,"mega-drain"],[20,"yawn"],[24,"acid-armor"],[28,"giga-drain"],[32,"guard-swap"],[36,"body-slam"],[40,"recover"],[44,"bug-buzz"],[48,"final-gambit"]],"l":0},"617":{"t":["bug"],"b":[80,70,40,100,60,145],"m":[[1,"absorb"],[1,"protect"],[5,"leech-life"],[8,"double-team"],[8,"curse"],[8,"bide"],[10,"acid"],[15,"mega-drain"],[19,"quick-attack"],[20,"yawn"],[23,"swift"],[24,"agility"],[24,"acid-armor"],[28,"giga-drain"],[28,"me-first"],[32,"power-swap"],[32,"guard-swap"],[40,"recover"],[44,"bug-buzz"],[48,"final-gambit"],[52,"toxic"]],"l":0},"618":{"t":["ground","electric"],"b":[109,66,84,81,99,32],"m":[[1,"mud-slap"],[1,"mud-sport"],[5,"tackle"],[5,"endure"],[5,"bide"],[9,"water-gun"],[14,"thunder-shock"],[17,"camouflage"],[19,"mud-shot"],[20,"charge"],[23,"revenge"],[27,"electroweb"],[30,"electric-terrain"],[32,"mud-bomb"],[37,"sucker-punch"],[41,"dig"],[45,"bounce"],[50,"muddy-water"],[55,"discharge"],[55,"fissure"],[59,"thunderbolt"],[64,"earth-power"],[69,"flail"],[73,"thunder"]],"l":0},"619":{"t":["fighting"],"b":[45,85,50,55,50,65],"m":[[1,"pound"],[1,"detect"],[5,"fake-out"],[5,"meditate"],[10,"reversal"],[15,"fury-swipes"],[19,"low-kick"],[20,"quick-guard"],[24,"low-sweep"],[30,"u-turn"],[34,"brick-break"],[40,"hone-claws"],[50,"bounce"],[55,"calm-mind"],[65,"jump-kick"],[85,"high-jump-kick"]],"l":0},"620":{"t":["fighting"],"b":[65,125,60,95,60,105],"m":[[1,"pound"],[1,"detect"],[5,"fake-out"],[5,"meditate"],[10,"reversal"],[15,"fury-swipes"],[19,"low-kick"],[20,"wide-guard"],[20,"quick-guard"],[23,"low-sweep"],[30,"u-turn"],[35,"brick-break"],[40,"hone-claws"],[50,"bounce"],[59,"calm-mind"],[65,"jump-kick"],[85,"high-jump-kick"]],"l":0},"621":{"t":["dragon"],"b":[77,120,90,60,90,48],"m":[[1,"scratch"],[1,"leer"],[5,"bite"],[10,"dragon-tail"],[15,"metal-claw"],[20,"scary-face"],[25,"slash"],[30,"dragon-claw"],[35,"hone-claws"],[35,"revenge"],[40,"crunch"],[45,"iron-head"],[50,"rock-climb"],[69,"outrage"],[85,"superpower"]],"l":0},"622":{"t":["ground","ghost"],"b":[59,74,50,35,50,35],"m":[[1,"mud-slap"],[4,"defense-curl"],[5,"astonish"],[10,"pound"],[15,"rollout"],[16,"curse"],[19,"shadow-punch"],[23,"bulldoze"],[28,"night-shade"],[28,"iron-defense"],[33,"stomping-tantrum"],[37,"dig"],[41,"mega-punch"],[46,"heavy-slam"],[51,"phantom-force"],[64,"hammer-arm"],[68,"earthquake"],[73,"poltergeist"],[85,"focus-punch"]],"l":0},"623":{"t":["ground","ghost"],"b":[89,124,80,55,80,55],"m":[[1,"mud-slap"],[4,"defense-curl"],[5,"astonish"],[9,"pound"],[14,"rollout"],[16,"curse"],[19,"shadow-punch"],[23,"bulldoze"],[27,"night-shade"],[28,"iron-defense"],[32,"stomping-tantrum"],[37,"dig"],[41,"mega-punch"],[45,"heavy-slam"],[50,"high-horsepower"],[55,"phantom-force"],[65,"hammer-arm"],[69,"earthquake"],[74,"poltergeist"],[85,"focus-punch"]],"l":0},"624":{"t":["dark","steel"],"b":[45,85,70,40,40,60],"m":[[1,"scratch"],[1,"leer"],[6,"fury-cutter"],[10,"metal-claw"],[15,"torment"],[15,"beat-up"],[20,"fling"],[20,"scary-face"],[25,"payback"],[29,"thief"],[30,"metal-sound"],[33,"lash-out"],[38,"slash"],[41,"embargo"],[45,"iron-defense"],[45,"foul-play"],[50,"laser-focus"],[55,"iron-head"],[60,"swords-dance"],[65,"guillotine"]],"l":0},"625":{"t":["dark","steel"],"b":[65,125,100,60,70,70],"m":[[1,"scratch"],[1,"leer"],[6,"fury-cutter"],[11,"metal-claw"],[15,"torment"],[15,"beat-up"],[19,"fling"],[20,"scary-face"],[24,"payback"],[29,"thief"],[30,"metal-sound"],[33,"lash-out"],[37,"throat-chop"],[41,"embargo"],[42,"slash"],[45,"iron-defense"],[47,"foul-play"],[50,"laser-focus"],[57,"iron-head"],[64,"swords-dance"],[71,"guillotine"]],"l":0},"626":{"t":["normal"],"b":[95,110,95,40,95,55],"m":[[1,"tackle"],[1,"leer"],[5,"pursuit"],[5,"focus-energy"],[10,"fury-attack"],[15,"cut"],[19,"revenge"],[20,"scary-face"],[25,"horn-attack"],[30,"reversal"],[35,"facade"],[39,"strength"],[44,"throat-chop"],[45,"swords-dance"],[55,"giga-impact"],[75,"head-charge"],[85,"megahorn"]],"l":0},"627":{"t":["normal","flying"],"b":[70,83,50,37,50,60],"m":[[1,"leer"],[1,"peck"],[5,"fury-attack"],[6,"hone-claws"],[12,"wing-attack"],[17,"cut"],[18,"tailwind"],[24,"scary-face"],[30,"facade"],[34,"strength"],[39,"dual-wingbeat"],[42,"whirlwind"],[45,"body-slam"],[49,"fly"],[53,"take-down"],[60,"defog"],[65,"thrash"],[85,"brave-bird"]],"l":0},"628":{"t":["normal","flying"],"b":[100,123,75,57,75,80],"m":[[1,"leer"],[1,"peck"],[6,"fury-attack"],[6,"hone-claws"],[12,"wing-attack"],[17,"cut"],[18,"tailwind"],[24,"scary-face"],[30,"facade"],[34,"strength"],[38,"dual-wingbeat"],[42,"whirlwind"],[45,"body-slam"],[50,"fly"],[54,"take-down"],[64,"defog"],[65,"superpower"],[85,"thrash"],[90,"brave-bird"]],"l":0},"629":{"t":["dark","flying"],"b":[70,55,75,45,65,60],"m":[[1,"gust"],[1,"leer"],[6,"fury-attack"],[6,"flatter"],[12,"pluck"],[16,"payback"],[18,"tailwind"],[21,"thief"],[26,"knock-off"],[28,"punishment"],[30,"iron-defense"],[30,"lash-out"],[34,"throat-chop"],[36,"whirlwind"],[39,"dual-wingbeat"],[45,"fly"],[49,"foul-play"],[50,"embargo"],[54,"nasty-plot"],[60,"defog"],[64,"mirror-move"],[65,"brave-bird"],[66,"attract"]],"l":0},"630":{"t":["dark","flying"],"b":[110,65,105,55,95,80],"m":[[1,"gust"],[1,"leer"],[6,"fury-attack"],[6,"flatter"],[12,"pluck"],[16,"payback"],[18,"tailwind"],[20,"thief"],[25,"knock-off"],[28,"punishment"],[30,"iron-defense"],[30,"lash-out"],[34,"throat-chop"],[36,"whirlwind"],[38,"dual-wingbeat"],[45,"fly"],[50,"foul-play"],[50,"embargo"],[54,"bone-rush"],[57,"nasty-plot"],[64,"defog"],[64,"mirror-move"],[65,"hurricane"],[72,"attract"],[85,"brave-bird"]],"l":0},"631":{"t":["fire"],"b":[85,97,66,105,66,65],"m":[[1,"lick"],[5,"tackle"],[6,"odor-sleuth"],[10,"fury-swipes"],[15,"incinerate"],[19,"bug-bite"],[20,"stockpile"],[20,"spit-up"],[20,"swallow"],[25,"slash"],[26,"snatch"],[30,"fire-punch"],[35,"flame-burst"],[39,"fire-lash"],[40,"hone-claws"],[45,"amnesia"],[45,"heat-wave"],[65,"inferno"],[85,"flare-blitz"],[89,"overheat"]],"l":0},"632":{"t":["bug","steel"],"b":[58,109,112,48,48,109],"m":[[1,"sand-attack"],[1,"fury-cutter"],[5,"vice-grip"],[9,"metal-claw"],[14,"beat-up"],[19,"bug-bite"],[23,"bite"],[24,"agility"],[28,"dig"],[33,"x-scissor"],[38,"crunch"],[40,"metal-sound"],[44,"iron-head"],[48,"entrainment"],[52,"iron-defense"],[56,"guillotine"]],"l":0},"633":{"t":["dark","dragon"],"b":[52,65,50,45,50,38],"m":[[1,"tackle"],[1,"focus-energy"],[6,"dragon-rage"],[10,"dragon-breath"],[12,"roar"],[14,"bite"],[19,"dragon-tail"],[24,"headbutt"],[24,"work-up"],[28,"slam"],[33,"crunch"],[36,"scary-face"],[44,"body-slam"],[56,"nasty-plot"],[64,"dragon-rush"],[84,"outrage"]],"l":0},"634":{"t":["dark","dragon"],"b":[72,85,70,65,70,58],"m":[[1,"tackle"],[1,"focus-energy"],[6,"dragon-rage"],[11,"dragon-breath"],[12,"roar"],[15,"bite"],[20,"dragon-tail"],[24,"work-up"],[25,"headbutt"],[29,"slam"],[33,"lash-out"],[36,"scary-face"],[38,"crunch"],[43,"dragon-pulse"],[47,"body-slam"],[60,"nasty-plot"],[64,"dragon-rush"],[84,"outrage"]],"l":0},"635":{"t":["dark","dragon"],"b":[92,105,90,125,90,98],"m":[[1,"tackle"],[1,"focus-energy"],[6,"dragon-rage"],[11,"dragon-breath"],[12,"roar"],[15,"bite"],[19,"snarl"],[24,"headbutt"],[24,"work-up"],[29,"slam"],[33,"lash-out"],[36,"scary-face"],[37,"scale-shot"],[42,"dark-pulse"],[47,"dragon-pulse"],[51,"body-slam"],[55,"hyper-voice"],[60,"nasty-plot"],[68,"hyper-beam"],[85,"outrage"],[89,"draco-meteor"]],"l":0},"636":{"t":["bug","fire"],"b":[55,85,55,50,55,60],"m":[[1,"ember"],[1,"string-shot"],[6,"flame-charge"],[11,"absorb"],[16,"struggle-bug"],[20,"pounce"],[24,"flame-wheel"],[29,"bug-bite"],[30,"screech"],[34,"u-turn"],[38,"lunge"],[48,"take-down"],[54,"amnesia"],[65,"fire-blast"],[85,"double-edge"],[89,"flare-blitz"]],"l":0},"637":{"t":["bug","fire"],"b":[85,60,65,135,105,100],"m":[[1,"ember"],[1,"string-shot"],[10,"absorb"],[14,"struggle-bug"],[19,"incinerate"],[24,"gust"],[30,"screech"],[30,"mystical-fire"],[40,"whirlwind"],[42,"bug-buzz"],[47,"flamethrower"],[52,"take-down"],[54,"amnesia"],[56,"heat-wave"],[59,"quiver-dance"],[65,"hurricane"],[70,"fire-blast"],[78,"rage-powder"],[85,"double-edge"],[89,"overheat"]],"l":0},"638":{"t":["steel","fighting"],"b":[91,90,129,90,72,108],"m":[[1,"leer"],[1,"quick-attack"],[1,"helping-hand"],[1,"work-up"],[7,"metal-claw"],[14,"quick-guard"],[15,"reversal"],[19,"revenge"],[28,"retaliate"],[33,"smart-strike"],[35,"metal-burst"],[37,"brick-break"],[41,"aura-sphere"],[46,"flash-cannon"],[51,"take-down"],[55,"sacred-sword"],[56,"swords-dance"],[69,"close-combat"]],"l":1},"639":{"t":["rock","fighting"],"b":[91,129,90,72,90,108],"m":[[1,"leer"],[1,"quick-attack"],[1,"helping-hand"],[1,"work-up"],[7,"smack-down"],[14,"quick-guard"],[15,"reversal"],[19,"revenge"],[23,"rock-tomb"],[28,"retaliate"],[33,"brick-break"],[37,"rock-blast"],[42,"take-down"],[49,"sacred-sword"],[56,"swords-dance"],[65,"stone-edge"],[85,"close-combat"]],"l":1},"640":{"t":["grass","fighting"],"b":[91,90,72,90,129,108],"m":[[1,"leer"],[1,"quick-attack"],[1,"helping-hand"],[1,"work-up"],[7,"magical-leaf"],[14,"quick-guard"],[15,"reversal"],[20,"revenge"],[28,"retaliate"],[32,"brick-break"],[37,"bullet-seed"],[41,"aura-sphere"],[42,"synthesis"],[45,"seed-bomb"],[50,"take-down"],[55,"energy-ball"],[56,"swords-dance"],[59,"sacred-sword"],[69,"close-combat"],[85,"solar-beam"],[90,"solar-blade"],[94,"leaf-storm"]],"l":1},"641":{"t":["flying"],"b":[79,115,70,125,80,111],"m":[[1,"astonish"],[5,"gust"],[5,"leer"],[10,"swagger"],[13,"revenge"],[18,"acrobatics"],[22,"bite"],[25,"agility"],[26,"aerial-ace"],[30,"tailwind"],[31,"air-cutter"],[36,"air-slash"],[40,"crunch"],[45,"extrasensory"],[50,"fly"],[55,"uproar"],[60,"rain-dance"],[65,"hammer-arm"],[69,"bleakwind-storm"],[74,"dark-pulse"],[79,"hurricane"],[85,"thrash"]],"l":1},"642":{"t":["electric","flying"],"b":[79,115,70,125,80,111],"m":[[1,"astonish"],[1,"nasty-plot"],[5,"thunder-shock"],[5,"leer"],[10,"swagger"],[13,"revenge"],[18,"charge-beam"],[23,"acrobatics"],[25,"agility"],[25,"heal-block"],[27,"electroweb"],[30,"charge"],[31,"bite"],[36,"sky-drop"],[41,"electro-ball"],[45,"shock-wave"],[49,"thunder-punch"],[54,"volt-switch"],[59,"crunch"],[60,"rain-dance"],[63,"discharge"],[67,"fly"],[72,"thunderbolt"],[77,"uproar"],[81,"hammer-arm"],[85,"wildbolt-storm"],[90,"dark-pulse"],[94,"thunder"],[98,"thrash"]],"l":1},"643":{"t":["dragon","fire"],"b":[100,120,100,150,120,90],"m":[[1,"fire-fang"],[1,"noble-roar"],[6,"dragon-breath"],[10,"ancient-power"],[14,"slash"],[19,"incinerate"],[24,"crunch"],[28,"extrasensory"],[32,"scale-shot"],[37,"dragon-claw"],[42,"mystical-fire"],[46,"dragon-pulse"],[50,"flamethrower"],[55,"heat-wave"],[60,"hyper-voice"],[65,"fusion-flare"],[69,"fire-blast"],[72,"imprison"],[85,"outrage"],[89,"overheat"],[93,"draco-meteor"],[98,"blue-flare"]],"l":1},"644":{"t":["dragon","electric"],"b":[100,150,120,120,100,90],"m":[[1,"dragon-breath"],[1,"noble-roar"],[6,"ancient-power"],[11,"thunder-fang"],[15,"slash"],[19,"dragon-tail"],[24,"crunch"],[29,"zen-headbutt"],[33,"thunder-punch"],[37,"scale-shot"],[42,"dragon-claw"],[47,"wild-charge"],[56,"hyper-voice"],[65,"fusion-bolt"],[72,"imprison"],[85,"outrage"],[89,"bolt-strike"]],"l":1},"645":{"t":["ground","flying"],"b":[89,125,90,115,80,101],"m":[[1,"sand-tomb"],[5,"smack-down"],[5,"leer"],[7,"punishment"],[10,"mud-shot"],[10,"block"],[15,"bulldoze"],[20,"rock-tomb"],[25,"swords-dance"],[30,"imprison"],[30,"scorching-sands"],[35,"stomping-tantrum"],[40,"dig"],[44,"rock-slide"],[48,"earth-power"],[53,"extrasensory"],[57,"fly"],[60,"sandstorm"],[65,"sandsear-storm"],[70,"stone-edge"],[75,"hammer-arm"],[75,"fissure"],[80,"earthquake"],[85,"outrage"]],"l":1},"646":{"t":["dragon","ice"],"b":[125,130,90,130,90,95],"m":[[1,"dragon-breath"],[1,"noble-roar"],[5,"ancient-power"],[9,"glaciate"],[14,"slash"],[16,"endeavor"],[24,"dragon-pulse"],[30,"freeze-dry"],[34,"icicle-spear"],[40,"hyper-voice"],[48,"scary-face"],[60,"ice-beam"],[64,"imprison"],[80,"blizzard"],[85,"outrage"],[88,"sheer-cold"],[90,"draco-meteor"]],"l":1},"647":{"t":["water","fighting"],"b":[91,72,90,129,90,108],"m":[[1,"leer"],[1,"helping-hand"],[1,"aqua-jet"],[1,"work-up"],[6,"secret-sword"],[10,"bubble-beam"],[14,"quick-guard"],[27,"retaliate"],[32,"scald"],[42,"take-down"],[46,"surf"],[56,"swords-dance"],[65,"hydro-pump"],[85,"focus-blast"]],"l":1},"648":{"t":["normal","psychic"],"b":[100,77,77,128,128,90],"m":[[1,"quick-attack"],[6,"confusion"],[10,"round"],[14,"sing"],[21,"teeter-dance"],[21,"acrobatics"],[30,"relic-song"],[34,"psyshock"],[43,"u-turn"],[50,"wake-up-slap"],[55,"tera-blast"],[59,"psychic"],[64,"hyper-voice"],[71,"role-play"],[84,"close-combat"],[85,"perish-song"]],"l":1},"649":{"t":["bug","steel"],"b":[71,120,95,120,95,99],"m":[[1,"quick-attack"],[6,"fury-cutter"],[7,"screech"],[14,"metal-claw"],[18,"struggle-bug"],[22,"magnet-bomb"],[28,"flame-charge"],[33,"slash"],[35,"metal-sound"],[37,"u-turn"],[41,"leech-life"],[46,"flash-cannon"],[49,"magnet-rise"],[51,"tri-attack"],[56,"bug-buzz"],[63,"simple-beam"],[73,"hyper-beam"],[77,"lock-on"],[85,"zap-cannon"],[90,"techno-blast"],[91,"self-destruct"]],"l":1},"650":{"t":["grass"],"b":[56,61,65,48,45,38],"m":[[1,"growl"],[1,"tackle"],[5,"vine-whip"],[10,"rollout"],[15,"bite"],[15,"leech-seed"],[19,"trailblaze"],[23,"grassy-glide"],[28,"pin-missile"],[33,"take-down"],[37,"giga-drain"],[39,"bulk-up"],[41,"bullet-seed"],[45,"pain-split"],[46,"seed-bomb"],[51,"mud-shot"],[55,"wood-hammer"]],"l":0},"651":{"t":["grass"],"b":[61,78,95,56,58,57],"m":[[1,"growl"],[1,"tackle"],[5,"vine-whip"],[9,"rollout"],[14,"bite"],[15,"leech-seed"],[19,"trailblaze"],[23,"grassy-glide"],[27,"needle-arm"],[32,"seed-bomb"],[37,"pin-missile"],[38,"bulk-up"],[41,"take-down"],[45,"mud-shot"],[47,"pain-split"],[54,"wood-hammer"]],"l":0},"652":{"t":["grass","fighting"],"b":[88,107,122,74,75,64],"m":[[1,"growl"],[1,"tackle"],[6,"vine-whip"],[10,"rollout"],[14,"bite"],[15,"leech-seed"],[19,"reversal"],[24,"trailblaze"],[28,"grassy-glide"],[32,"low-kick"],[36,"spiky-shield"],[37,"low-sweep"],[41,"pin-missile"],[45,"needle-arm"],[48,"bulk-up"],[50,"take-down"],[55,"brick-break"],[59,"bullet-seed"],[60,"pain-split"],[63,"body-press"],[68,"seed-bomb"],[73,"mud-shot"],[77,"hammer-arm"],[81,"giga-impact"],[86,"wood-hammer"],[91,"close-combat"]],"l":0},"653":{"t":["fire"],"b":[40,45,40,62,60,60],"m":[[1,"scratch"],[1,"tail-whip"],[6,"ember"],[11,"howl"],[15,"incinerate"],[19,"psybeam"],[25,"light-screen"],[25,"lucky-chant"],[30,"burning-jealousy"],[35,"fire-pledge"],[39,"psyshock"],[43,"flamethrower"],[43,"sunny-day"],[46,"magic-room"],[48,"will-o-wisp"],[53,"psychic"],[57,"heat-wave"],[65,"fire-blast"],[85,"overheat"]],"l":0},"654":{"t":["fire"],"b":[59,59,58,90,70,73],"m":[[1,"scratch"],[1,"tail-whip"],[5,"ember"],[11,"howl"],[15,"incinerate"],[19,"psybeam"],[25,"lucky-chant"],[28,"light-screen"],[30,"burning-jealousy"],[35,"fire-pledge"],[40,"psyshock"],[44,"flamethrower"],[48,"heat-wave"],[52,"sunny-day"],[53,"will-o-wisp"],[56,"magic-room"],[58,"psychic"],[65,"fire-blast"],[85,"overheat"]],"l":0},"655":{"t":["fire","psychic"],"b":[75,69,72,114,100,104],"m":[[1,"scratch"],[1,"tail-whip"],[5,"ember"],[11,"howl"],[15,"stored-power"],[20,"incinerate"],[24,"psybeam"],[25,"lucky-chant"],[28,"light-screen"],[30,"burning-jealousy"],[35,"mystical-fire"],[40,"psychic-noise"],[44,"expanding-force"],[48,"fire-pledge"],[53,"flamethrower"],[58,"heat-wave"],[62,"will-o-wisp"],[62,"sunny-day"],[66,"psychic"],[68,"magic-room"],[70,"shadow-ball"],[74,"fire-blast"],[85,"future-sight"],[89,"overheat"]],"l":0},"656":{"t":["water"],"b":[41,56,40,62,44,71],"m":[[1,"pound"],[1,"growl"],[5,"water-gun"],[10,"lick"],[15,"water-pulse"],[18,"smokescreen"],[21,"round"],[25,"fling"],[29,"smack-down"],[34,"waterfall"],[35,"substitute"],[39,"scald"],[43,"bounce"],[43,"double-team"],[47,"surf"],[65,"hydro-pump"]],"l":0},"657":{"t":["water"],"b":[54,63,52,83,56,97],"m":[[1,"pound"],[1,"growl"],[6,"water-gun"],[10,"lick"],[14,"water-pulse"],[19,"smokescreen"],[23,"round"],[28,"fling"],[32,"waterfall"],[36,"scald"],[40,"substitute"],[41,"smack-down"],[46,"bounce"],[50,"double-team"],[50,"surf"],[65,"hydro-pump"]],"l":0},"658":{"t":["water","dark"],"b":[72,95,67,103,71,122],"m":[[1,"pound"],[1,"growl"],[6,"water-gun"],[11,"lick"],[15,"water-shuriken"],[19,"water-pulse"],[19,"smokescreen"],[24,"fling"],[28,"spikes"],[29,"thief"],[33,"shadow-sneak"],[37,"round"],[42,"substitute"],[42,"waterfall"],[46,"dark-pulse"],[50,"scald"],[55,"smack-down"],[56,"double-team"],[60,"aerial-ace"],[64,"bounce"],[68,"surf"],[70,"haze"],[73,"extrasensory"],[78,"hydro-pump"]],"l":0},"659":{"t":["normal"],"b":[38,36,38,32,36,57],"m":[[1,"leer"],[1,"mud-slap"],[1,"agility"],[5,"tackle"],[6,"laser-focus"],[10,"double-slap"],[15,"mud-shot"],[19,"flail"],[23,"cut"],[25,"odor-sleuth"],[28,"hidden-power"],[32,"double-kick"],[33,"swords-dance"],[36,"bulldoze"],[41,"dig"],[46,"bounce"],[50,"take-down"],[54,"super-fang"],[59,"earthquake"]],"l":0},"660":{"t":["normal","ground"],"b":[85,95,77,50,77,78],"m":[[1,"leer"],[1,"mud-slap"],[1,"agility"],[5,"tackle"],[6,"laser-focus"],[10,"double-slap"],[15,"mud-shot"],[19,"hidden-power"],[23,"flail"],[25,"odor-sleuth"],[28,"cut"],[33,"double-kick"],[37,"bulldoze"],[41,"dig"],[43,"swords-dance"],[46,"bounce"],[51,"take-down"],[55,"super-fang"],[65,"earthquake"],[70,"hammer-arm"],[85,"mega-kick"]],"l":0},"661":{"t":["normal","flying"],"b":[45,50,43,40,38,62],"m":[[1,"growl"],[1,"peck"],[5,"tackle"],[10,"ember"],[15,"flail"],[20,"swift"],[24,"air-cutter"],[25,"agility"],[28,"acrobatics"],[29,"natural-gift"],[33,"razor-wind"],[35,"tailwind"],[38,"aerial-ace"],[41,"me-first"],[42,"facade"],[45,"roost"],[46,"dual-wingbeat"],[51,"flame-charge"],[56,"steel-wing"],[60,"take-down"],[64,"fly"],[70,"double-edge"],[85,"brave-bird"]],"l":0},"662":{"t":["fire","flying"],"b":[62,73,55,56,52,84],"m":[[1,"growl"],[1,"peck"],[6,"tackle"],[10,"ember"],[15,"flail"],[20,"swift"],[25,"air-cutter"],[29,"flame-charge"],[29,"agility"],[29,"natural-gift"],[33,"acrobatics"],[38,"razor-wind"],[41,"me-first"],[43,"tailwind"],[43,"facade"],[47,"temper-flare"],[51,"dual-wingbeat"],[56,"take-down"],[57,"roost"],[61,"steel-wing"],[65,"fly"],[69,"fire-blast"],[85,"flare-blitz"],[90,"double-edge"],[94,"brave-bird"]],"l":0},"663":{"t":["fire","flying"],"b":[78,81,71,74,69,126],"m":[[1,"growl"],[1,"peck"],[6,"tackle"],[11,"ember"],[15,"flame-charge"],[19,"flail"],[24,"incinerate"],[29,"agility"],[29,"swift"],[29,"natural-gift"],[33,"air-cutter"],[37,"acrobatics"],[41,"me-first"],[42,"razor-wind"],[47,"tailwind"],[47,"temper-flare"],[51,"dual-wingbeat"],[55,"flamethrower"],[60,"heat-wave"],[65,"roost"],[65,"take-down"],[69,"steel-wing"],[74,"hurricane"],[79,"fire-blast"],[85,"brave-bird"],[89,"flare-blitz"],[94,"double-edge"]],"l":0},"664":{"t":["bug"],"b":[38,35,40,27,25,35],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[15,"bug-bite"]],"l":0},"665":{"t":["bug"],"b":[45,22,60,27,30,29],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[15,"bug-bite"],[20,"struggle-bug"]],"l":0},"666":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"667":{"t":["fire","normal"],"b":[62,50,58,73,54,72],"m":[[1,"tackle"],[1,"leer"],[6,"ember"],[8,"work-up"],[11,"headbutt"],[15,"noble-roar"],[15,"swift"],[20,"take-down"],[25,"fire-fang"],[28,"endeavor"],[30,"tera-blast"],[36,"flamethrower"],[41,"crunch"],[46,"hyper-voice"],[50,"heat-wave"],[65,"overheat"]],"l":0},"668":{"t":["fire","normal"],"b":[86,68,72,109,66,106],"m":[[1,"tackle"],[1,"leer"],[6,"ember"],[8,"work-up"],[11,"headbutt"],[15,"noble-roar"],[15,"swift"],[23,"fire-fang"],[28,"endeavor"],[30,"burning-jealousy"],[35,"tera-blast"],[39,"flamethrower"],[43,"crunch"],[48,"heat-wave"],[53,"hyper-voice"],[68,"overheat"]],"l":0},"669":{"t":["fairy"],"b":[44,38,39,61,79,42],"m":[[1,"tackle"],[5,"vine-whip"],[10,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[23,"magical-leaf"],[24,"grassy-terrain"],[30,"dazzling-gleam"],[33,"synthesis"],[33,"aromatherapy"],[36,"giga-drain"],[37,"misty-terrain"],[41,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"670":{"t":["fairy"],"b":[54,45,47,75,98,52],"m":[[1,"tackle"],[5,"vine-whip"],[9,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"wish"],[20,"draining-kiss"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"671":{"t":["fairy"],"b":[78,65,68,112,154,75],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"wish"],[20,"draining-kiss"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"672":{"t":["grass"],"b":[66,65,48,62,57,52],"m":[[1,"tackle"],[1,"growth"],[7,"vine-whip"],[9,"tail-whip"],[12,"leech-seed"],[13,"razor-leaf"],[16,"worry-seed"],[17,"magical-leaf"],[20,"synthesis"],[22,"take-down"],[27,"bulldoze"],[32,"seed-bomb"],[34,"bulk-up"],[45,"leaf-blade"],[50,"milk-drink"],[65,"double-edge"],[85,"solar-beam"],[89,"leaf-storm"]],"l":0},"673":{"t":["grass"],"b":[123,100,62,97,81,68],"m":[[1,"tackle"],[1,"growth"],[7,"vine-whip"],[9,"tail-whip"],[12,"leech-seed"],[13,"razor-leaf"],[16,"worry-seed"],[18,"magical-leaf"],[20,"synthesis"],[22,"take-down"],[27,"bulldoze"],[32,"seed-bomb"],[34,"bulk-up"],[36,"aerial-ace"],[52,"leaf-blade"],[58,"milk-drink"],[65,"earthquake"],[85,"solar-beam"],[89,"double-edge"],[93,"leaf-storm"]],"l":0},"674":{"t":["fighting"],"b":[67,82,62,46,48,43],"m":[[1,"tackle"],[1,"leer"],[5,"arm-thrust"],[8,"taunt"],[12,"circle-throw"],[17,"comet-punch"],[20,"work-up"],[21,"low-sweep"],[25,"slash"],[30,"vital-throw"],[35,"brick-break"],[39,"crunch"],[40,"parting-shot"],[43,"body-slam"],[44,"entrainment"],[48,"sky-uppercut"],[68,"superpower"]],"l":0},"675":{"t":["fighting","dark"],"b":[95,124,78,69,71,58],"m":[[1,"tackle"],[1,"leer"],[5,"arm-thrust"],[8,"taunt"],[12,"circle-throw"],[17,"comet-punch"],[20,"work-up"],[22,"low-sweep"],[26,"slash"],[30,"night-slash"],[35,"vital-throw"],[40,"brick-break"],[44,"throat-chop"],[46,"parting-shot"],[48,"bullet-punch"],[52,"entrainment"],[53,"body-slam"],[58,"darkest-lariat"],[62,"foul-play"],[66,"sky-uppercut"],[71,"hammer-arm"],[85,"superpower"]],"l":0},"676":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"],[85,"double-edge"]],"l":0},"677":{"t":["psychic"],"b":[62,48,54,63,60,68],"m":[[1,"scratch"],[1,"leer"],[3,"fake-out"],[6,"disarming-voice"],[11,"confusion"],[18,"covet"],[22,"psybeam"],[30,"light-screen"],[30,"reflect"],[30,"psychic-noise"],[35,"expanding-force"],[45,"psychic"]],"l":0},"678":{"t":["psychic"],"b":[74,48,76,83,81,104],"m":[[1,"scratch"],[1,"leer"],[3,"fake-out"],[6,"disarming-voice"],[11,"confusion"],[12,"helping-hand"],[15,"charm"],[18,"covet"],[22,"psybeam"],[26,"sucker-punch"],[29,"role-play"],[31,"miracle-eye"],[31,"psychic-noise"],[34,"light-screen"],[34,"reflect"],[36,"expanding-force"],[44,"imprison"],[49,"quick-guard"],[50,"psychic"],[59,"misty-terrain"]],"l":0},"679":{"t":["steel","ghost"],"b":[45,80,100,35,37,28],"m":[[1,"tackle"],[5,"fury-cutter"],[8,"autotomize"],[9,"shadow-sneak"],[14,"aerial-ace"],[16,"metal-sound"],[19,"pursuit"],[23,"gyro-ball"],[28,"slash"],[32,"iron-defense"],[33,"night-slash"],[37,"shadow-claw"],[40,"power-trick"],[41,"iron-head"],[44,"swords-dance"],[48,"sacred-sword"]],"l":0},"680":{"t":["steel","ghost"],"b":[59,110,150,45,49,35],"m":[[1,"tackle"],[6,"fury-cutter"],[8,"autotomize"],[10,"shadow-sneak"],[15,"aerial-ace"],[16,"metal-sound"],[20,"pursuit"],[24,"gyro-ball"],[28,"slash"],[32,"iron-defense"],[33,"night-slash"],[38,"shadow-claw"],[42,"iron-head"],[44,"power-trick"],[50,"swords-dance"],[56,"sacred-sword"]],"l":0},"681":{"t":["steel","ghost"],"b":[60,50,140,50,140,60],"m":[[1,"tackle"],[6,"fury-cutter"],[8,"autotomize"],[10,"shadow-sneak"],[14,"aerial-ace"],[16,"metal-sound"],[19,"pursuit"],[24,"gyro-ball"],[28,"slash"],[32,"night-slash"],[32,"iron-defense"],[37,"shadow-claw"],[42,"shadow-ball"],[44,"power-trick"],[45,"kings-shield"],[46,"flash-cannon"],[50,"swords-dance"],[50,"sacred-sword"]],"l":0},"682":{"t":["fairy"],"b":[78,52,60,63,65,23],"m":[[1,"sweet-scent"],[1,"fairy-wind"],[6,"sweet-kiss"],[8,"odor-sleuth"],[11,"echoed-voice"],[12,"aromatherapy"],[15,"draining-kiss"],[18,"attract"],[21,"flail"],[24,"misty-terrain"],[27,"psychic"],[30,"charm"],[32,"dazzling-gleam"],[33,"calm-mind"],[36,"moonblast"],[39,"skill-swap"]],"l":0},"683":{"t":["fairy"],"b":[101,72,72,99,89,29],"m":[[1,"sweet-scent"],[1,"fairy-wind"],[5,"sweet-kiss"],[8,"odor-sleuth"],[10,"echoed-voice"],[12,"aromatherapy"],[15,"draining-kiss"],[18,"attract"],[21,"flail"],[24,"misty-terrain"],[27,"psychic"],[30,"charm"],[32,"dazzling-gleam"],[33,"calm-mind"],[37,"moonblast"],[39,"skill-swap"],[42,"psych-up"],[57,"reflect"]],"l":0},"684":{"t":["fairy"],"b":[62,48,66,59,57,49],"m":[[1,"tackle"],[1,"sweet-scent"],[3,"play-nice"],[6,"fairy-wind"],[9,"aromatherapy"],[12,"draining-kiss"],[15,"fake-tears"],[18,"round"],[21,"string-shot"],[24,"cotton-spore"],[27,"energy-ball"],[30,"wish"],[31,"dazzling-gleam"],[36,"cotton-guard"],[39,"endeavor"],[58,"light-screen"],[67,"safeguard"]],"l":0},"685":{"t":["fairy"],"b":[82,80,86,85,75,72],"m":[[1,"tackle"],[1,"sweet-scent"],[3,"play-nice"],[6,"fairy-wind"],[9,"aromatherapy"],[12,"draining-kiss"],[15,"fake-tears"],[18,"round"],[21,"string-shot"],[24,"cotton-spore"],[27,"energy-ball"],[30,"wish"],[32,"dazzling-gleam"],[36,"play-rough"],[36,"cotton-guard"],[39,"endeavor"],[42,"sticky-web"],[58,"light-screen"],[67,"safeguard"]],"l":0},"686":{"t":["dark","psychic"],"b":[53,54,53,37,46,45],"m":[[1,"peck"],[4,"reflect"],[6,"tackle"],[11,"hypnosis"],[15,"payback"],[18,"swagger"],[20,"pluck"],[25,"psywave"],[29,"psybeam"],[31,"switcheroo"],[31,"light-screen"],[33,"thief"],[36,"topsy-turvy"],[38,"knock-off"],[43,"slash"],[47,"night-slash"],[51,"psycho-cut"],[56,"lash-out"],[61,"foul-play"],[65,"superpower"],[73,"future-sight"]],"l":0},"687":{"t":["dark","psychic"],"b":[86,92,88,68,75,73],"m":[[1,"peck"],[4,"reflect"],[6,"tackle"],[11,"hypnosis"],[15,"payback"],[18,"swagger"],[19,"pluck"],[24,"psywave"],[29,"psybeam"],[31,"light-screen"],[33,"switcheroo"],[33,"thief"],[37,"knock-off"],[42,"slash"],[42,"topsy-turvy"],[47,"night-slash"],[51,"psycho-cut"],[55,"lash-out"],[60,"throat-chop"],[65,"foul-play"],[69,"superpower"],[77,"future-sight"]],"l":0},"688":{"t":["rock","water"],"b":[42,52,67,39,56,50],"m":[[1,"mud-slap"],[1,"sand-attack"],[4,"withdraw"],[5,"scratch"],[10,"water-gun"],[15,"fury-cutter"],[19,"smack-down"],[23,"rock-tomb"],[24,"rock-polish"],[28,"fury-swipes"],[32,"hone-claws"],[33,"clamp"],[37,"slash"],[40,"shell-smash"],[41,"scald"],[46,"rock-slide"],[51,"rock-blast"],[55,"razor-shell"],[59,"night-slash"],[64,"liquidation"],[69,"cross-chop"],[73,"stone-edge"]],"l":0},"689":{"t":["rock","water"],"b":[72,105,115,54,86,68],"m":[[1,"mud-slap"],[1,"sand-attack"],[4,"withdraw"],[5,"scratch"],[9,"water-gun"],[14,"fury-cutter"],[19,"smack-down"],[23,"rock-tomb"],[24,"rock-polish"],[27,"fury-swipes"],[32,"hone-claws"],[32,"clamp"],[37,"slash"],[41,"scald"],[42,"shell-smash"],[45,"rock-slide"],[50,"rock-blast"],[55,"dive"],[59,"night-slash"],[64,"liquidation"],[69,"cross-chop"],[73,"stone-edge"],[85,"skull-bash"]],"l":0},"690":{"t":["poison","water"],"b":[50,60,60,60,60,30],"m":[[1,"tackle"],[1,"smokescreen"],[6,"acid"],[10,"feint-attack"],[14,"water-gun"],[15,"tail-whip"],[19,"chilling-water"],[19,"camouflage"],[20,"double-team"],[24,"flip-turn"],[28,"venoshock"],[32,"waterfall"],[37,"toxic"],[42,"dragon-pulse"],[46,"aqua-tail"],[51,"sludge-wave"],[65,"hydro-pump"],[85,"gunk-shot"]],"l":0},"691":{"t":["poison","dragon"],"b":[65,75,90,97,123,44],"m":[[1,"tackle"],[1,"smokescreen"],[6,"acid"],[11,"feint-attack"],[15,"twister"],[15,"tail-whip"],[19,"water-gun"],[19,"camouflage"],[20,"double-team"],[24,"dragon-tail"],[29,"flip-turn"],[33,"chilling-water"],[38,"venoshock"],[43,"scale-shot"],[47,"water-pulse"],[51,"waterfall"],[56,"toxic"],[61,"dragon-pulse"],[65,"aqua-tail"],[69,"sludge-wave"],[74,"hydro-pump"],[85,"outrage"],[89,"draco-meteor"]],"l":0},"692":{"t":["water"],"b":[50,53,62,58,63,44],"m":[[1,"water-gun"],[1,"splash"],[5,"vice-grip"],[7,"water-sport"],[10,"flail"],[15,"chilling-water"],[19,"flip-turn"],[24,"smack-down"],[25,"hone-claws"],[29,"bubble-beam"],[33,"waterfall"],[35,"swords-dance"],[37,"scald"],[42,"aura-sphere"],[47,"bounce"],[51,"surf"],[65,"crabhammer"],[70,"hydro-pump"]],"l":0},"693":{"t":["water"],"b":[71,73,88,120,89,59],"m":[[1,"water-gun"],[1,"splash"],[5,"vice-grip"],[7,"water-sport"],[10,"flail"],[15,"chilling-water"],[20,"smack-down"],[24,"bubble-beam"],[25,"hone-claws"],[30,"scald"],[35,"swords-dance"],[42,"aura-sphere"],[46,"surf"],[50,"bounce"],[57,"dark-pulse"],[63,"dragon-pulse"],[67,"hydro-pump"]],"l":0},"694":{"t":["electric","normal"],"b":[44,38,33,61,43,70],"m":[[1,"tail-whip"],[1,"mud-slap"],[5,"pound"],[9,"thunder-shock"],[15,"cut"],[16,"charge"],[20,"charge-beam"],[24,"electroweb"],[28,"swift"],[33,"electro-ball"],[38,"bulldoze"],[40,"electrify"],[42,"razor-wind"],[46,"volt-switch"],[51,"thunder-wave"],[56,"thunderbolt"],[60,"thunder"]],"l":0},"695":{"t":["electric","normal"],"b":[62,55,52,109,94,109],"m":[[1,"tail-whip"],[1,"mud-slap"],[6,"pound"],[10,"thunder-shock"],[15,"cut"],[16,"charge"],[20,"charge-beam"],[25,"electroweb"],[29,"swift"],[33,"electro-ball"],[38,"bulldoze"],[40,"electrify"],[43,"razor-wind"],[47,"volt-switch"],[51,"thunder-wave"],[56,"thunderbolt"],[61,"hyper-voice"],[65,"thunder"]],"l":0},"696":{"t":["rock","dragon"],"b":[58,89,77,45,45,48],"m":[[1,"tackle"],[1,"tail-whip"],[4,"roar"],[8,"ancient-power"],[12,"charm"],[12,"bide"],[15,"stealth-rock"],[15,"rock-tomb"],[19,"bite"],[23,"dragon-tail"],[28,"stomp"],[33,"rock-slide"],[37,"rock-blast"],[41,"crunch"],[46,"dragon-claw"],[48,"horn-drill"],[56,"earthquake"],[65,"stone-edge"],[85,"thrash"],[90,"outrage"]],"l":0},"697":{"t":["rock","dragon"],"b":[82,121,119,69,59,71],"m":[[1,"tackle"],[1,"tail-whip"],[4,"roar"],[8,"ancient-power"],[12,"charm"],[12,"bide"],[15,"breaking-swipe"],[15,"stealth-rock"],[20,"rock-tomb"],[24,"bite"],[28,"stomp"],[33,"rock-slide"],[38,"rock-blast"],[42,"crunch"],[46,"dragon-claw"],[54,"horn-drill"],[56,"giga-impact"],[65,"earthquake"],[69,"stone-edge"],[85,"thrash"],[90,"outrage"],[94,"head-smash"]],"l":0},"698":{"t":["rock","ice"],"b":[77,59,50,67,63,46],"m":[[1,"growl"],[1,"powder-snow"],[4,"encore"],[8,"ancient-power"],[12,"icy-wind"],[17,"frost-breath"],[20,"mist"],[22,"take-down"],[26,"aurora-beam"],[30,"thunder-wave"],[32,"nature-power"],[35,"rock-slide"],[39,"rock-blast"],[43,"freeze-dry"],[44,"light-screen"],[48,"ice-beam"],[48,"hail"],[56,"hyper-beam"],[65,"stone-edge"],[69,"blizzard"]],"l":0},"699":{"t":["rock","ice"],"b":[123,77,72,99,92,58],"m":[[1,"growl"],[1,"powder-snow"],[4,"encore"],[8,"ancient-power"],[12,"icy-wind"],[17,"frost-breath"],[20,"mist"],[22,"take-down"],[26,"aurora-beam"],[30,"thunder-wave"],[32,"nature-power"],[35,"rock-blast"],[40,"freeze-dry"],[44,"ice-beam"],[48,"light-screen"],[54,"hail"],[62,"blizzard"],[67,"stone-edge"],[72,"hyper-beam"]],"l":0},"700":{"t":["fairy"],"b":[95,65,65,110,130,60],"m":[[1,"tackle"],[1,"tail-whip"],[1,"growl"],[1,"helping-hand"],[5,"sand-attack"],[6,"covet"],[10,"double-kick"],[15,"baby-doll-eyes"],[20,"swift"],[20,"refresh"],[25,"light-screen"],[25,"bite"],[30,"disarming-voice"],[30,"copycat"],[34,"draining-kiss"],[35,"misty-terrain"],[35,"baton-pass"],[36,"focus-energy"],[38,"dazzling-gleam"],[40,"skill-swap"],[45,"psych-up"],[45,"charm"],[45,"trump-card"],[50,"moonblast"],[70,"double-edge"],[85,"last-resort"],[85,"skull-bash"]],"l":0},"701":{"t":["fighting","flying"],"b":[78,92,75,74,63,118],"m":[[1,"tackle"],[1,"hone-claws"],[6,"karate-chop"],[8,"detect"],[11,"wing-attack"],[15,"low-kick"],[16,"encore"],[19,"low-sweep"],[20,"feather-dance"],[24,"fling"],[29,"brick-break"],[32,"taunt"],[33,"submission"],[36,"roost"],[37,"bounce"],[40,"swords-dance"],[45,"fly"],[52,"endeavor"],[65,"flying-press"],[85,"high-jump-kick"],[89,"sky-attack"]],"l":0},"702":{"t":["electric","fairy"],"b":[67,58,57,81,67,101],"m":[[1,"tail-whip"],[1,"nuzzle"],[5,"tackle"],[10,"charge"],[15,"thunder-shock"],[20,"charge-beam"],[20,"charm"],[24,"draining-kiss"],[28,"electroweb"],[33,"electro-ball"],[35,"rest"],[35,"snore"],[38,"thunder-wave"],[42,"parabolic-charge"],[46,"volt-switch"],[51,"dazzling-gleam"],[55,"entrainment"],[56,"discharge"],[60,"thunderbolt"],[64,"super-fang"],[69,"thunder"]],"l":0},"703":{"t":["rock","fairy"],"b":[50,50,150,50,150,50],"m":[[1,"tackle"],[1,"harden"],[5,"guard-split"],[5,"rock-throw"],[8,"sharpen"],[15,"flail"],[18,"reflect"],[20,"rock-tomb"],[25,"rock-polish"],[30,"light-screen"],[30,"rock-blast"],[34,"dazzling-gleam"],[40,"skill-swap"],[45,"power-gem"],[50,"stealth-rock"],[55,"moonblast"],[65,"stone-edge"],[70,"safeguard"],[85,"meteor-beam"]],"l":0},"704":{"t":["dragon"],"b":[45,50,35,55,75,40],"m":[[1,"absorb"],[6,"tackle"],[10,"bubble"],[13,"bide"],[14,"dragon-breath"],[15,"protect"],[20,"flail"],[25,"water-pulse"],[30,"rain-dance"],[35,"dragon-pulse"],[41,"curse"],[45,"body-slam"],[50,"muddy-water"],[70,"outrage"],[85,"draco-meteor"]],"l":0},"705":{"t":["dragon"],"b":[68,75,53,83,113,60],"m":[[1,"absorb"],[6,"tackle"],[11,"bubble"],[13,"bide"],[15,"protect"],[15,"dragon-breath"],[20,"flail"],[25,"water-pulse"],[30,"rain-dance"],[35,"dragon-pulse"],[40,"acid-spray"],[43,"curse"],[49,"body-slam"],[56,"muddy-water"],[76,"outrage"],[85,"draco-meteor"]],"l":0},"706":{"t":["dragon"],"b":[90,100,70,110,150,80],"m":[[1,"absorb"],[5,"tackle"],[10,"bubble"],[13,"bide"],[14,"dragon-breath"],[15,"protect"],[20,"flail"],[25,"water-pulse"],[30,"rain-dance"],[30,"dragon-claw"],[35,"dragon-pulse"],[40,"acid-spray"],[43,"curse"],[45,"aqua-tail"],[50,"body-slam"],[58,"muddy-water"],[78,"power-whip"],[85,"outrage"],[90,"draco-meteor"]],"l":0},"707":{"t":["steel","fairy"],"b":[57,80,91,80,87,75],"m":[[1,"astonish"],[5,"tackle"],[10,"fairy-wind"],[12,"torment"],[15,"spikes"],[16,"fairy-lock"],[16,"crafty-shield"],[20,"metal-sound"],[24,"draining-kiss"],[28,"recycle"],[30,"dazzling-gleam"],[32,"imprison"],[34,"mirror-shot"],[39,"flash-cannon"],[44,"play-rough"],[44,"magic-room"],[48,"foul-play"],[50,"heal-block"],[85,"last-resort"]],"l":0},"708":{"t":["ghost","grass"],"b":[43,70,48,50,60,38],"m":[[1,"astonish"],[5,"tackle"],[8,"leech-seed"],[9,"branch-poke"],[14,"confuse-ray"],[19,"night-shade"],[23,"trailblaze"],[24,"growth"],[27,"grassy-glide"],[32,"will-o-wisp"],[32,"curse"],[37,"feint-attack"],[40,"ingrain"],[41,"hex"],[45,"horn-leech"],[48,"destiny-bond"],[50,"shadow-claw"],[52,"forests-curse"],[55,"seed-bomb"],[59,"phantom-force"],[63,"poltergeist"],[76,"wood-hammer"]],"l":0},"709":{"t":["ghost","grass"],"b":[85,110,76,65,82,56],"m":[[1,"astonish"],[6,"tackle"],[8,"leech-seed"],[10,"branch-poke"],[14,"confuse-ray"],[19,"night-shade"],[24,"growth"],[24,"trailblaze"],[28,"grassy-glide"],[32,"will-o-wisp"],[32,"curse"],[37,"feint-attack"],[40,"ingrain"],[42,"hex"],[46,"shadow-claw"],[48,"destiny-bond"],[50,"horn-leech"],[52,"forests-curse"],[55,"seed-bomb"],[59,"phantom-force"],[63,"poltergeist"],[76,"wood-hammer"]],"l":0},"710":{"t":["ghost","grass"],"b":[49,66,70,44,55,51],"m":[[1,"astonish"],[1,"trick-or-treat"],[6,"shadow-sneak"],[11,"confuse-ray"],[15,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[24,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[36,"shadow-ball"],[40,"trick"],[44,"pain-split"]],"l":0},"711":{"t":["ghost","grass"],"b":[65,90,122,58,75,84],"m":[[1,"astonish"],[1,"trick-or-treat"],[5,"shadow-sneak"],[10,"confuse-ray"],[15,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[23,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[36,"shadow-ball"],[40,"trick"],[44,"pain-split"],[48,"phantom-force"],[68,"power-whip"],[85,"explosion"]],"l":0},"712":{"t":["ice"],"b":[55,69,85,32,35,28],"m":[[1,"harden"],[1,"rapid-spin"],[6,"powder-snow"],[9,"curse"],[12,"icy-wind"],[15,"protect"],[17,"frost-breath"],[20,"sharpen"],[21,"avalanche"],[25,"bite"],[27,"iron-defense"],[30,"ice-fang"],[30,"recover"],[35,"icicle-spear"],[39,"ice-spinner"],[43,"crunch"],[48,"take-down"],[56,"double-edge"]],"l":0},"713":{"t":["ice"],"b":[95,117,184,44,46,28],"m":[[1,"harden"],[1,"rapid-spin"],[6,"powder-snow"],[9,"curse"],[12,"icy-wind"],[15,"protect"],[17,"frost-breath"],[20,"sharpen"],[22,"avalanche"],[26,"body-slam"],[27,"iron-defense"],[30,"bite"],[30,"recover"],[35,"ice-fang"],[40,"icicle-spear"],[44,"ice-spinner"],[48,"crunch"],[53,"take-down"],[58,"icicle-crash"],[71,"double-edge"],[85,"skull-bash"]],"l":0},"714":{"t":["flying","dragon"],"b":[40,30,35,45,40,55],"m":[[1,"absorb"],[6,"tackle"],[10,"gust"],[12,"double-team"],[14,"leech-life"],[18,"agility"],[19,"supersonic"],[24,"bite"],[28,"air-cutter"],[28,"whirlwind"],[32,"dragon-claw"],[37,"razor-wind"],[40,"screech"],[42,"super-fang"],[44,"roost"],[46,"air-slash"],[49,"tailwind"],[50,"dragon-pulse"],[65,"hurricane"],[85,"draco-meteor"]],"l":0},"715":{"t":["flying","dragon"],"b":[85,70,80,97,80,123],"m":[[1,"absorb"],[6,"tackle"],[11,"gust"],[12,"double-team"],[15,"leech-life"],[18,"agility"],[19,"supersonic"],[24,"aerial-ace"],[28,"whirlwind"],[29,"bite"],[33,"air-cutter"],[37,"dragon-claw"],[40,"screech"],[42,"razor-wind"],[44,"roost"],[47,"super-fang"],[51,"air-slash"],[51,"tailwind"],[56,"dragon-pulse"],[65,"hurricane"],[85,"draco-meteor"],[89,"boomburst"]],"l":0},"716":{"t":["fairy"],"b":[126,131,95,131,98,99],"m":[[1,"tackle"],[1,"gravity"],[5,"light-screen"],[10,"aurora-beam"],[15,"nature-power"],[15,"draining-kiss"],[20,"night-slash"],[25,"aromatherapy"],[30,"psych-up"],[30,"dazzling-gleam"],[35,"horn-leech"],[40,"misty-terrain"],[45,"ingrain"],[45,"play-rough"],[50,"take-down"],[60,"moonblast"],[65,"geomancy"],[65,"heal-pulse"],[85,"giga-impact"],[89,"megahorn"],[93,"close-combat"],[98,"outrage"]],"l":1},"717":{"t":["dark","flying"],"b":[126,131,95,131,98,99],"m":[[1,"gust"],[1,"double-team"],[5,"razor-wind"],[5,"taunt"],[10,"snarl"],[15,"disable"],[15,"acrobatics"],[20,"thief"],[24,"aerial-ace"],[25,"tailwind"],[28,"sucker-punch"],[30,"roost"],[35,"air-slash"],[40,"dark-pulse"],[45,"oblivion-wing"],[50,"psychic"],[55,"fly"],[59,"phantom-force"],[63,"foul-play"],[68,"dragon-rush"],[73,"hurricane"],[85,"hyper-beam"],[89,"focus-blast"],[94,"sky-attack"]],"l":1},"718":{"t":["dragon","ground"],"b":[108,100,121,81,95,95],"m":[[1,"bind"],[6,"dragon-breath"],[8,"haze"],[10,"bite"],[14,"bulldoze"],[19,"thousand-arrows"],[23,"thousand-waves"],[24,"safeguard"],[27,"crunch"],[40,"dragon-pulse"],[45,"lands-wrath"],[49,"high-horsepower"],[56,"glare"],[59,"camouflage"],[64,"sandstorm"],[65,"core-enforcer"],[72,"coil"],[72,"dragon-dance"],[80,"earthquake"],[88,"extreme-speed"],[92,"outrage"]],"l":1},"719":{"t":["rock","fairy"],"b":[50,100,150,100,150,50],"m":[[1,"tackle"],[1,"harden"],[5,"sharpen"],[7,"guard-split"],[12,"reflect"],[14,"smack-down"],[18,"draining-kiss"],[22,"flail"],[28,"ancient-power"],[33,"dazzling-gleam"],[35,"rock-polish"],[42,"light-screen"],[45,"play-rough"],[46,"trick-room"],[49,"rock-slide"],[56,"skill-swap"],[63,"power-gem"],[68,"diamond-storm"],[70,"stealth-rock"],[70,"safeguard"],[77,"moonblast"],[85,"meteor-beam"]],"l":1},"720":{"t":["psychic","ghost"],"b":[80,110,60,150,130,70],"m":[[1,"confusion"],[1,"destiny-bond"],[1,"ally-switch"],[6,"astonish"],[10,"trick"],[10,"magic-coat"],[15,"light-screen"],[19,"psybeam"],[25,"skill-swap"],[29,"guard-split"],[29,"power-split"],[30,"psychic-noise"],[34,"psyshock"],[39,"phantom-force"],[50,"trick-room"],[50,"wonder-room"],[55,"shadow-ball"],[68,"nasty-plot"],[75,"hyperspace-hole"],[85,"psychic"],[90,"future-sight"]],"l":1},"721":{"t":["fire","water"],"b":[80,110,120,130,90,70],"m":[[1,"fire-spin"],[5,"water-gun"],[6,"leer"],[12,"weather-ball"],[17,"fire-fang"],[24,"water-pulse"],[30,"scary-face"],[36,"incinerate"],[42,"stomp"],[47,"flamethrower"],[51,"heat-wave"],[55,"body-slam"],[60,"scald"],[60,"mist"],[60,"haze"],[65,"take-down"],[69,"steam-eruption"],[73,"fire-blast"],[85,"overheat"],[90,"explosion"]],"l":1},"17201":{"t":["electric"],"b":[20,40,15,35,35,60],"m":[[1,"tail-whip"],[1,"thunder-shock"],[4,"play-nice"],[8,"sweet-kiss"],[15,"charge-beam"],[16,"nasty-plot"],[20,"electroweb"],[20,"charm"],[25,"shock-wave"],[29,"thunder-wave"],[33,"volt-switch"],[38,"thunder-punch"],[45,"thunderbolt"],[49,"wild-charge"],[65,"thunder"],[85,"zap-cannon"]],"l":0},"20101":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20102":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20103":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20104":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20105":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20106":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20107":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20108":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20109":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20110":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20111":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20112":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20113":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20114":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20115":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20116":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20117":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20118":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20119":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20120":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20121":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20122":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20123":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20124":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20125":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20126":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"20127":{"t":["psychic"],"b":[48,72,48,72,48,48],"m":[[1,"hidden-power"]],"l":0},"35101":{"t":["fire"],"b":[70,70,70,70,70,70],"m":[[1,"tackle"],[10,"ember"],[15,"water-gun"],[19,"powder-snow"],[20,"rain-dance"],[20,"sunny-day"],[20,"hail"],[23,"headbutt"],[35,"hydro-pump"],[55,"blizzard"],[65,"fire-blast"],[69,"hurricane"]],"l":0},"35102":{"t":["water"],"b":[70,70,70,70,70,70],"m":[[1,"tackle"],[10,"ember"],[15,"water-gun"],[20,"powder-snow"],[20,"rain-dance"],[20,"sunny-day"],[20,"hail"],[24,"headbutt"],[35,"hydro-pump"],[55,"blizzard"],[65,"fire-blast"],[69,"hurricane"]],"l":0},"35103":{"t":["ice"],"b":[70,70,70,70,70,70],"m":[[1,"tackle"],[10,"ember"],[14,"water-gun"],[19,"powder-snow"],[20,"rain-dance"],[20,"sunny-day"],[20,"hail"],[24,"headbutt"],[35,"hydro-pump"],[55,"blizzard"],[65,"fire-blast"],[70,"hurricane"]],"l":0},"38601":{"t":["psychic"],"b":[50,180,20,180,20,150],"m":[[1,"wrap"],[1,"leer"],[7,"night-shade"],[13,"teleport"],[15,"stored-power"],[19,"psybeam"],[23,"knock-off"],[28,"psyshock"],[33,"psychic"],[37,"gravity"],[37,"snatch"],[43,"skill-swap"],[43,"psycho-shift"],[51,"hyper-beam"],[55,"cosmic-power"],[61,"recover"],[71,"psycho-boost"]],"l":1},"38602":{"t":["psychic"],"b":[50,70,160,70,160,90],"m":[[1,"wrap"],[1,"leer"],[7,"night-shade"],[13,"teleport"],[15,"stored-power"],[20,"psybeam"],[24,"knock-off"],[28,"psyshock"],[33,"psychic"],[37,"gravity"],[37,"snatch"],[43,"skill-swap"],[43,"psycho-shift"],[51,"hyper-beam"],[55,"cosmic-power"],[61,"recover"],[71,"psycho-boost"]],"l":1},"38603":{"t":["psychic"],"b":[50,95,90,95,90,180],"m":[[1,"wrap"],[1,"leer"],[7,"night-shade"],[13,"teleport"],[15,"stored-power"],[20,"psybeam"],[25,"knock-off"],[29,"psyshock"],[33,"psychic"],[37,"gravity"],[37,"snatch"],[43,"skill-swap"],[43,"psycho-shift"],[51,"hyper-beam"],[55,"cosmic-power"],[61,"recover"],[71,"psycho-boost"]],"l":1},"41201":{"t":["bug"],"b":[40,29,45,29,45,36],"m":[[1,"protect"],[10,"tackle"],[15,"bug-bite"],[20,"string-shot"],[20,"hidden-power"]],"l":0},"41202":{"t":["bug"],"b":[40,29,45,29,45,36],"m":[[1,"protect"],[10,"tackle"],[15,"bug-bite"],[20,"string-shot"],[20,"hidden-power"]],"l":0},"41301":{"t":["bug","ground"],"b":[60,79,105,59,85,36],"m":[[1,"protect"],[10,"tackle"],[15,"struggle-bug"],[20,"quiver-dance"],[20,"grass-knot"],[20,"string-shot"],[24,"bug-bite"],[28,"hidden-power"],[29,"growth"],[33,"confusion"],[35,"captivate"],[38,"razor-leaf"],[41,"attract"],[42,"giga-drain"],[47,"psybeam"],[52,"flail"],[56,"psychic"],[60,"energy-ball"],[65,"bug-buzz"],[70,"leaf-storm"]],"l":0},"41302":{"t":["bug","steel"],"b":[60,69,95,69,95,36],"m":[[1,"protect"],[10,"tackle"],[15,"struggle-bug"],[20,"quiver-dance"],[20,"grass-knot"],[20,"string-shot"],[25,"bug-bite"],[29,"growth"],[29,"hidden-power"],[34,"confusion"],[35,"captivate"],[39,"razor-leaf"],[41,"attract"],[43,"giga-drain"],[47,"psybeam"],[52,"flail"],[57,"psychic"],[61,"energy-ball"],[65,"bug-buzz"],[70,"leaf-storm"]],"l":0},"42101":{"t":["grass"],"b":[70,60,70,87,78,85],"m":[[1,"tackle"],[1,"morning-sun"],[6,"leafage"],[10,"growth"],[15,"helping-hand"],[15,"grass-knot"],[20,"magical-leaf"],[25,"sunny-day"],[28,"leech-seed"],[30,"giga-drain"],[35,"take-down"],[40,"lucky-chant"],[48,"worry-seed"],[54,"solar-beam"]],"l":0},"42201":{"t":["water"],"b":[76,48,48,57,62,34],"m":[[1,"mud-slap"],[2,"mud-sport"],[5,"water-gun"],[5,"harden"],[10,"recover"],[11,"mud-bomb"],[16,"water-pulse"],[20,"brine"],[24,"hidden-power"],[29,"ancient-power"],[34,"body-slam"],[38,"waterfall"],[40,"rain-dance"],[42,"scald"],[45,"memento"],[47,"muddy-water"],[51,"earth-power"],[55,"hydro-pump"]],"l":0},"42301":{"t":["water","ground"],"b":[111,83,68,92,82,39],"m":[[1,"mud-slap"],[2,"mud-sport"],[5,"water-gun"],[5,"harden"],[10,"recover"],[11,"mud-bomb"],[16,"water-pulse"],[20,"brine"],[24,"hidden-power"],[29,"ancient-power"],[34,"body-slam"],[38,"stomping-tantrum"],[42,"dig"],[46,"rain-dance"],[47,"waterfall"],[52,"scald"],[53,"memento"],[56,"muddy-water"],[60,"earth-power"],[65,"earthquake"],[70,"hydro-pump"]],"l":0},"47901":{"t":["electric","fire"],"b":[50,65,107,105,107,86],"m":[[1,"double-team"],[1,"astonish"],[5,"thunder-shock"],[10,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[19,"electroweb"],[23,"night-shade"],[28,"electro-ball"],[33,"thunder-wave"],[37,"ominous-wind"],[40,"substitute"],[41,"shock-wave"],[45,"trick"],[46,"volt-switch"],[51,"shadow-ball"],[55,"thunderbolt"],[59,"uproar"],[65,"thunder"],[85,"overheat"]],"l":0},"47902":{"t":["electric","water"],"b":[50,65,107,105,107,86],"m":[[1,"double-team"],[1,"astonish"],[5,"thunder-shock"],[10,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[20,"electroweb"],[24,"night-shade"],[28,"electro-ball"],[33,"thunder-wave"],[38,"ominous-wind"],[40,"substitute"],[42,"shock-wave"],[45,"trick"],[46,"volt-switch"],[51,"shadow-ball"],[56,"thunderbolt"],[60,"uproar"],[65,"thunder"],[70,"hydro-pump"]],"l":0},"47903":{"t":["electric","ice"],"b":[50,65,107,105,107,86],"m":[[1,"double-team"],[1,"astonish"],[6,"thunder-shock"],[10,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[20,"electroweb"],[25,"night-shade"],[29,"electro-ball"],[33,"thunder-wave"],[38,"ominous-wind"],[40,"substitute"],[43,"shock-wave"],[45,"trick"],[47,"volt-switch"],[51,"shadow-ball"],[56,"thunderbolt"],[61,"uproar"],[65,"thunder"],[70,"blizzard"]],"l":0},"47904":{"t":["electric","flying"],"b":[50,65,107,105,107,86],"m":[[1,"double-team"],[1,"astonish"],[6,"thunder-shock"],[11,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[19,"electroweb"],[24,"night-shade"],[29,"electro-ball"],[33,"thunder-wave"],[37,"ominous-wind"],[40,"substitute"],[42,"shock-wave"],[45,"trick"],[47,"volt-switch"],[51,"shadow-ball"],[56,"thunderbolt"],[61,"air-slash"],[65,"uproar"],[69,"thunder"]],"l":0},"47905":{"t":["electric","grass"],"b":[50,65,107,105,107,86],"m":[[1,"double-team"],[1,"astonish"],[5,"thunder-shock"],[10,"confuse-ray"],[15,"charge"],[15,"charge-beam"],[19,"electroweb"],[23,"night-shade"],[28,"electro-ball"],[33,"thunder-wave"],[37,"ominous-wind"],[40,"substitute"],[42,"shock-wave"],[45,"trick"],[47,"volt-switch"],[51,"shadow-ball"],[55,"thunderbolt"],[60,"uproar"],[65,"thunder"],[85,"leaf-storm"]],"l":0},"48701":{"t":["ghost","dragon"],"b":[150,120,100,120,100,90],"m":[[1,"shadow-sneak"],[1,"defog"],[6,"ominous-wind"],[10,"dragon-breath"],[15,"ancient-power"],[21,"hex"],[28,"slash"],[32,"shadow-ball"],[35,"scary-face"],[45,"dragon-pulse"],[49,"pain-split"],[50,"phantom-force"],[50,"heal-block"],[56,"aura-sphere"],[65,"poltergeist"],[70,"earth-power"],[84,"destiny-bond"],[85,"shadow-force"],[89,"outrage"],[94,"draco-meteor"]],"l":1},"49201":{"t":["grass","flying"],"b":[100,103,75,120,75,127],"m":[[1,"growth"],[1,"defense-curl"],[10,"magical-leaf"],[19,"leech-seed"],[28,"synthesis"],[30,"bullet-seed"],[35,"seed-bomb"],[37,"sweet-scent"],[40,"giga-drain"],[45,"petal-blizzard"],[46,"natural-gift"],[49,"play-rough"],[54,"air-slash"],[55,"worry-seed"],[64,"grassy-terrain"],[64,"aromatherapy"],[70,"energy-ball"],[82,"sweet-kiss"],[82,"grass-whistle"],[87,"solar-beam"],[91,"healing-wish"],[91,"lucky-chant"],[92,"seed-flare"],[100,"leaf-storm"]],"l":1},"49301":{"t":["fire"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[25,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-fire"]],"l":1},"49302":{"t":["water"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[24,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-water"]],"l":1},"49303":{"t":["grass"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[23,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-grass"]],"l":1},"49304":{"t":["electric"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[24,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-electric"]],"l":1},"49305":{"t":["ice"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[25,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-ice"]],"l":1},"49306":{"t":["fighting"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[24,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-fighting"]],"l":1},"49307":{"t":["poison"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[24,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-poison"]],"l":1},"49308":{"t":["ground"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[23,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-ground"]],"l":1},"49309":{"t":["flying"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[24,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-flying"]],"l":1},"49310":{"t":["psychic"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[25,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"judgment-psychic"],[70,"recover"],[90,"perish-song"],[90,"future-sight"]],"l":1},"49311":{"t":["bug"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[24,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-bug"]],"l":1},"49312":{"t":["rock"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[23,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-rock"]],"l":1},"49313":{"t":["ghost"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[24,"swift"],[29,"earth-power"],[34,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-ghost"]],"l":1},"49314":{"t":["dragon"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[24,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-dragon"]],"l":1},"49315":{"t":["dark"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[20,"cut"],[25,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-dark"]],"l":1},"49316":{"t":["steel"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[24,"swift"],[29,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-steel"]],"l":1},"49317":{"t":["fairy"],"b":[120,120,120,120,120,120],"m":[[1,"seismic-toss"],[1,"cosmic-power"],[1,"natural-gift"],[1,"punishment"],[10,"gravity"],[15,"echoed-voice"],[19,"cut"],[23,"swift"],[28,"earth-power"],[33,"hyper-voice"],[50,"healing-wish"],[50,"refresh"],[50,"hyper-beam"],[70,"future-sight"],[70,"recover"],[90,"perish-song"],[90,"judgment-fairy"]],"l":1},"52101":{"t":["normal","flying"],"b":[80,115,80,65,55,93],"m":[[1,"gust"],[1,"growl"],[4,"leer"],[8,"quick-attack"],[12,"taunt"],[15,"aerial-ace"],[20,"swagger"],[26,"feather-dance"],[30,"secret-power"],[36,"detect"],[50,"roost"],[50,"sky-attack"],[58,"tailwind"]],"l":0},"55001":{"t":["water"],"b":[70,92,65,80,55,98],"m":[[1,"tail-whip"],[1,"water-gun"],[5,"uproar"],[9,"flail"],[14,"aqua-jet"],[19,"chilling-water"],[20,"scary-face"],[23,"water-pulse"],[27,"flip-turn"],[28,"soak"],[32,"bite"],[37,"waterfall"],[40,"final-gambit"],[41,"crunch"],[45,"take-down"],[56,"wave-crash"],[76,"thrash"],[85,"head-smash"]],"l":0},"55501":{"t":["fire","psychic"],"b":[105,30,105,140,105,55],"m":[[1,"confusion"],[12,"incinerate"],[16,"work-up"],[20,"flame-burst"],[25,"psybeam"],[29,"extrasensory"],[33,"uproar"],[38,"flamethrower"],[44,"psychic"],[64,"fire-blast"],[84,"focus-blast"]],"l":0},"58501":{"t":["normal","grass"],"b":[60,60,50,40,50,75],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"trailblaze"],[20,"grassy-glide"],[25,"feint-attack"],[28,"aromatherapy"],[29,"bullet-seed"],[32,"charm"],[33,"take-down"],[38,"zen-headbutt"],[41,"nature-power"],[43,"seed-bomb"],[50,"jump-kick"],[70,"double-edge"],[85,"leaf-storm"]],"l":0},"58502":{"t":["normal","grass"],"b":[60,60,50,40,50,75],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"trailblaze"],[19,"grassy-glide"],[24,"feint-attack"],[28,"aromatherapy"],[29,"bullet-seed"],[32,"charm"],[33,"take-down"],[38,"zen-headbutt"],[41,"nature-power"],[43,"seed-bomb"],[50,"jump-kick"],[70,"double-edge"],[85,"leaf-storm"]],"l":0},"58503":{"t":["normal","grass"],"b":[60,60,50,40,50,75],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"trailblaze"],[19,"grassy-glide"],[24,"feint-attack"],[28,"aromatherapy"],[29,"bullet-seed"],[32,"charm"],[33,"take-down"],[37,"zen-headbutt"],[41,"nature-power"],[42,"seed-bomb"],[50,"jump-kick"],[70,"double-edge"],[85,"leaf-storm"]],"l":0},"58601":{"t":["normal","grass"],"b":[80,100,70,60,70,95],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"cut"],[20,"trailblaze"],[25,"grassy-glide"],[28,"aromatherapy"],[29,"feint-attack"],[33,"horn-leech"],[36,"charm"],[38,"bullet-seed"],[41,"nature-power"],[43,"take-down"],[47,"zen-headbutt"],[51,"seed-bomb"],[56,"petal-blizzard"],[65,"jump-kick"],[85,"double-edge"]],"l":0},"58602":{"t":["normal","grass"],"b":[80,100,70,60,70,95],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"cut"],[19,"trailblaze"],[24,"grassy-glide"],[28,"aromatherapy"],[29,"feint-attack"],[33,"horn-leech"],[36,"charm"],[37,"bullet-seed"],[41,"nature-power"],[42,"take-down"],[47,"zen-headbutt"],[51,"seed-bomb"],[55,"petal-blizzard"],[65,"jump-kick"],[85,"double-edge"]],"l":0},"58603":{"t":["normal","grass"],"b":[80,100,70,60,70,95],"m":[[1,"tackle"],[1,"camouflage"],[4,"growl"],[7,"sand-attack"],[10,"double-kick"],[13,"leech-seed"],[15,"cut"],[19,"trailblaze"],[23,"grassy-glide"],[28,"feint-attack"],[28,"aromatherapy"],[33,"horn-leech"],[36,"charm"],[37,"bullet-seed"],[41,"take-down"],[41,"nature-power"],[46,"zen-headbutt"],[51,"seed-bomb"],[55,"petal-blizzard"],[65,"jump-kick"],[85,"double-edge"]],"l":0},"59201":{"t":["water","ghost"],"b":[55,40,50,65,85,40],"m":[[1,"absorb"],[1,"water-sport"],[5,"water-gun"],[9,"poison-sting"],[14,"night-shade"],[16,"rain-dance"],[19,"water-pulse"],[23,"bubble-beam"],[27,"hex"],[28,"recover"],[32,"scald"],[37,"shadow-ball"],[44,"destiny-bond"],[52,"hydro-pump"],[55,"wring-out"],[72,"water-spout"]],"l":0},"59301":{"t":["water","ghost"],"b":[100,60,70,85,105,60],"m":[[1,"absorb"],[1,"water-sport"],[5,"water-gun"],[9,"poison-sting"],[14,"night-shade"],[16,"rain-dance"],[19,"water-pulse"],[23,"bubble-beam"],[27,"hex"],[28,"recover"],[32,"scald"],[37,"shadow-ball"],[48,"destiny-bond"],[52,"hydro-pump"],[55,"wring-out"],[72,"water-spout"]],"l":0},"64101":{"t":["flying"],"b":[79,100,80,110,90,121],"m":[[1,"astonish"],[5,"gust"],[5,"leer"],[10,"swagger"],[13,"revenge"],[18,"acrobatics"],[23,"bite"],[25,"agility"],[27,"aerial-ace"],[30,"tailwind"],[31,"air-cutter"],[36,"air-slash"],[41,"crunch"],[45,"extrasensory"],[50,"fly"],[55,"uproar"],[60,"rain-dance"],[65,"hammer-arm"],[69,"bleakwind-storm"],[74,"dark-pulse"],[79,"hurricane"],[85,"thrash"]],"l":1},"64201":{"t":["electric","flying"],"b":[79,105,70,145,80,101],"m":[[1,"astonish"],[1,"nasty-plot"],[5,"thunder-shock"],[5,"leer"],[10,"swagger"],[13,"revenge"],[18,"acrobatics"],[23,"bite"],[25,"agility"],[25,"heal-block"],[27,"sky-drop"],[30,"charge"],[31,"charge-beam"],[36,"electroweb"],[41,"electro-ball"],[45,"shock-wave"],[49,"volt-switch"],[54,"crunch"],[59,"fly"],[60,"rain-dance"],[63,"discharge"],[67,"thunderbolt"],[72,"uproar"],[77,"hammer-arm"],[81,"wildbolt-storm"],[85,"dark-pulse"],[90,"thunder"]],"l":1},"64501":{"t":["ground","flying"],"b":[89,145,90,105,80,91],"m":[[1,"sand-tomb"],[5,"leer"],[6,"mud-shot"],[7,"punishment"],[10,"block"],[11,"smack-down"],[15,"scorching-sands"],[20,"rock-tomb"],[25,"swords-dance"],[30,"imprison"],[30,"bulldoze"],[35,"sandsear-storm"],[39,"rock-slide"],[45,"extrasensory"],[50,"fly"],[60,"sandstorm"],[65,"stomping-tantrum"],[69,"dig"],[73,"stone-edge"],[75,"fissure"],[78,"hammer-arm"],[83,"earthquake"],[87,"outrage"]],"l":1},"64601":{"t":["dragon","ice"],"b":[125,170,100,120,90,95],"m":[[1,"dragon-breath"],[1,"noble-roar"],[5,"ancient-power"],[10,"glaciate"],[15,"slash"],[16,"endeavor"],[24,"dragon-pulse"],[30,"freeze-dry"],[48,"scary-face"],[50,"fusion-bolt"],[64,"imprison"],[65,"icicle-spear"],[80,"blizzard"],[85,"draco-meteor"],[88,"sheer-cold"],[90,"outrage"],[94,"freeze-shock"]],"l":1},"64602":{"t":["dragon","ice"],"b":[125,120,90,170,100,95],"m":[[1,"dragon-breath"],[1,"noble-roar"],[5,"ancient-power"],[9,"glaciate"],[14,"slash"],[16,"endeavor"],[24,"dragon-pulse"],[32,"freeze-dry"],[40,"hyper-voice"],[48,"scary-face"],[60,"fusion-flare"],[64,"imprison"],[65,"ice-beam"],[80,"blizzard"],[85,"draco-meteor"],[88,"sheer-cold"],[90,"ice-burn"]],"l":1},"64801":{"t":["normal","fighting"],"b":[100,128,90,77,77,128],"m":[[1,"confusion"],[5,"round"],[9,"quick-attack"],[14,"sing"],[21,"teeter-dance"],[21,"acrobatics"],[30,"relic-song"],[34,"psyshock"],[43,"u-turn"],[50,"tera-blast"],[54,"wake-up-slap"],[59,"psychic"],[64,"hyper-voice"],[71,"role-play"],[84,"close-combat"],[85,"perish-song"]],"l":1},"64901":{"t":["bug","steel"],"b":[71,120,95,120,95,99],"m":[[1,"quick-attack"],[5,"fury-cutter"],[7,"screech"],[14,"metal-claw"],[19,"struggle-bug"],[24,"magnet-bomb"],[28,"flame-charge"],[32,"slash"],[35,"metal-sound"],[37,"u-turn"],[42,"leech-life"],[46,"flash-cannon"],[49,"magnet-rise"],[50,"tri-attack"],[56,"bug-buzz"],[63,"simple-beam"],[73,"hyper-beam"],[77,"lock-on"],[85,"zap-cannon"],[89,"techno-blast-water"],[91,"self-destruct"]],"l":1},"64902":{"t":["bug","steel"],"b":[71,120,95,120,95,99],"m":[[1,"quick-attack"],[6,"fury-cutter"],[7,"screech"],[14,"metal-claw"],[18,"struggle-bug"],[23,"magnet-bomb"],[28,"flame-charge"],[32,"slash"],[35,"metal-sound"],[36,"u-turn"],[41,"leech-life"],[46,"flash-cannon"],[49,"magnet-rise"],[50,"tri-attack"],[56,"bug-buzz"],[63,"simple-beam"],[73,"hyper-beam"],[77,"lock-on"],[85,"zap-cannon"],[89,"techno-blast-electric"],[91,"self-destruct"]],"l":1},"64903":{"t":["bug","steel"],"b":[71,120,95,120,95,99],"m":[[1,"quick-attack"],[6,"fury-cutter"],[7,"screech"],[14,"metal-claw"],[18,"struggle-bug"],[22,"magnet-bomb"],[28,"flame-charge"],[33,"slash"],[35,"metal-sound"],[37,"u-turn"],[41,"leech-life"],[46,"flash-cannon"],[49,"magnet-rise"],[51,"tri-attack"],[56,"bug-buzz"],[63,"simple-beam"],[73,"hyper-beam"],[77,"lock-on"],[85,"zap-cannon"],[89,"techno-blast-fire"],[91,"self-destruct"]],"l":1},"64904":{"t":["bug","steel"],"b":[71,120,95,120,95,99],"m":[[1,"quick-attack"],[5,"fury-cutter"],[7,"screech"],[14,"metal-claw"],[19,"struggle-bug"],[23,"magnet-bomb"],[28,"flame-charge"],[33,"slash"],[35,"metal-sound"],[38,"u-turn"],[42,"leech-life"],[46,"flash-cannon"],[49,"magnet-rise"],[51,"tri-attack"],[56,"bug-buzz"],[63,"simple-beam"],[73,"hyper-beam"],[77,"lock-on"],[85,"zap-cannon"],[90,"techno-blast-ice"],[91,"self-destruct"]],"l":1},"66601":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[15,"bug-bite"],[19,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[37,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66602":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[16,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[34,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66603":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[37,"draining-kiss"],[41,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66604":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66605":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[25,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[43,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66606":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[15,"bug-bite"],[19,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[37,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66607":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[16,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[34,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66608":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66609":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[25,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66610":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[15,"bug-bite"],[19,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[32,"supersonic"],[37,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66611":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[15,"bug-bite"],[19,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[37,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66612":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[16,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[34,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66613":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66614":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[25,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[43,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66615":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[15,"bug-bite"],[19,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[37,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66616":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[11,"gust"],[12,"light-screen"],[16,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[34,"supersonic"],[38,"draining-kiss"],[43,"air-slash"],[45,"quiver-dance"],[48,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66617":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[34,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66618":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[24,"air-cutter"],[28,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[42,"air-slash"],[45,"quiver-dance"],[46,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66619":{"t":["bug","flying"],"b":[80,52,50,90,50,89],"m":[[1,"tackle"],[1,"string-shot"],[6,"stun-spore"],[9,"protect"],[10,"gust"],[12,"light-screen"],[15,"bug-bite"],[20,"struggle-bug"],[25,"air-cutter"],[29,"psybeam"],[31,"safeguard"],[31,"aromatherapy"],[33,"supersonic"],[38,"draining-kiss"],[43,"air-slash"],[45,"quiver-dance"],[47,"bug-buzz"],[55,"hurricane"],[55,"powder"]],"l":0},"66801":{"t":["fire","normal"],"b":[86,68,72,109,66,106],"m":[[1,"tackle"],[1,"leer"],[5,"ember"],[8,"work-up"],[11,"headbutt"],[15,"noble-roar"],[16,"swift"],[23,"fire-fang"],[28,"endeavor"],[30,"burning-jealousy"],[35,"tera-blast"],[40,"flamethrower"],[44,"crunch"],[48,"heat-wave"],[53,"hyper-voice"],[68,"overheat"]],"l":0},"66901":{"t":["fairy"],"b":[44,38,39,61,79,42],"m":[[1,"tackle"],[5,"vine-whip"],[9,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"draining-kiss"],[20,"wish"],[24,"magical-leaf"],[24,"grassy-terrain"],[30,"dazzling-gleam"],[33,"synthesis"],[33,"aromatherapy"],[36,"giga-drain"],[37,"misty-terrain"],[41,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"66902":{"t":["fairy"],"b":[44,38,39,61,79,42],"m":[[1,"tackle"],[6,"vine-whip"],[10,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"draining-kiss"],[20,"wish"],[24,"magical-leaf"],[24,"grassy-terrain"],[30,"dazzling-gleam"],[33,"synthesis"],[33,"aromatherapy"],[36,"giga-drain"],[37,"misty-terrain"],[41,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"66903":{"t":["fairy"],"b":[44,38,39,61,79,42],"m":[[1,"tackle"],[6,"vine-whip"],[10,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"draining-kiss"],[20,"wish"],[24,"grassy-terrain"],[25,"magical-leaf"],[30,"dazzling-gleam"],[33,"synthesis"],[33,"aromatherapy"],[36,"giga-drain"],[37,"misty-terrain"],[41,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"66904":{"t":["fairy"],"b":[44,38,39,61,79,42],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"lucky-chant"],[11,"fairy-wind"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[24,"magical-leaf"],[24,"grassy-terrain"],[30,"dazzling-gleam"],[33,"synthesis"],[33,"aromatherapy"],[36,"giga-drain"],[37,"misty-terrain"],[41,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67001":{"t":["fairy"],"b":[54,45,47,75,98,52],"m":[[1,"tackle"],[5,"vine-whip"],[9,"fairy-wind"],[10,"safeguard"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"wish"],[20,"draining-kiss"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67002":{"t":["fairy"],"b":[54,45,47,75,98,52],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"wish"],[20,"draining-kiss"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67003":{"t":["fairy"],"b":[54,45,47,75,98,52],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"lucky-chant"],[11,"fairy-wind"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67004":{"t":["fairy"],"b":[54,45,47,75,98,52],"m":[[1,"tackle"],[5,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67101":{"t":["fairy"],"b":[78,65,68,112,154,75],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[20,"wish"],[20,"draining-kiss"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67102":{"t":["fairy"],"b":[78,65,68,112,154,75],"m":[[1,"tackle"],[6,"vine-whip"],[10,"safeguard"],[10,"lucky-chant"],[11,"fairy-wind"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67103":{"t":["fairy"],"b":[78,65,68,112,154,75],"m":[[1,"tackle"],[5,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67104":{"t":["fairy"],"b":[78,65,68,112,154,75],"m":[[1,"tackle"],[5,"vine-whip"],[10,"safeguard"],[10,"fairy-wind"],[10,"lucky-chant"],[15,"razor-leaf"],[19,"draining-kiss"],[20,"wish"],[25,"magical-leaf"],[27,"grassy-terrain"],[30,"dazzling-gleam"],[33,"aromatherapy"],[36,"giga-drain"],[38,"synthesis"],[43,"misty-terrain"],[46,"moonblast"],[54,"energy-ball"],[74,"petal-dance"]],"l":0},"67601":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67602":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67603":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67604":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67605":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67606":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67607":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67608":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67609":{"t":["normal"],"b":[75,80,60,65,90,102],"m":[[1,"tackle"],[1,"growl"],[5,"sand-attack"],[9,"baby-doll-eyes"],[12,"headbutt"],[15,"tail-whip"],[22,"bite"],[27,"odor-sleuth"],[35,"take-down"],[38,"charm"],[42,"sucker-punch"],[48,"cotton-guard"]],"l":0},"67801":{"t":["psychic"],"b":[74,48,76,83,81,104],"m":[[1,"scratch"],[1,"leer"],[3,"fake-out"],[6,"disarming-voice"],[10,"confusion"],[12,"helping-hand"],[15,"charm"],[18,"covet"],[23,"psybeam"],[28,"sucker-punch"],[29,"role-play"],[31,"miracle-eye"],[32,"psychic-noise"],[34,"light-screen"],[34,"reflect"],[36,"expanding-force"],[44,"imprison"],[49,"quick-guard"],[50,"psychic"],[59,"misty-terrain"]],"l":0},"68101":{"t":["steel","ghost"],"b":[60,140,50,140,50,60],"m":[[1,"tackle"],[5,"fury-cutter"],[8,"autotomize"],[10,"shadow-sneak"],[15,"aerial-ace"],[16,"metal-sound"],[19,"pursuit"],[24,"gyro-ball"],[29,"slash"],[32,"iron-defense"],[33,"night-slash"],[37,"shadow-claw"],[42,"shadow-ball"],[44,"power-trick"],[45,"kings-shield"],[47,"flash-cannon"],[50,"swords-dance"],[51,"sacred-sword"]],"l":0},"70031":{"t":["grass","poison"],"b":[80,100,123,122,120,80],"m":[[1,"tackle"],[1,"growl"],[5,"vine-whip"],[6,"growth"],[9,"leech-seed"],[12,"razor-leaf"],[17,"acid-spray"],[21,"magical-leaf"],[25,"venoshock"],[30,"poison-powder"],[30,"sweet-scent"],[35,"sleep-powder"],[37,"synthesis"],[39,"seed-bomb"],[44,"petal-blizzard"],[44,"worry-seed"],[49,"take-down"],[53,"poison-jab"],[57,"giga-drain"],[62,"grass-pledge"],[67,"sludge-bomb"],[71,"power-whip"],[85,"double-edge"],[90,"petal-dance"],[95,"solar-beam"],[99,"leaf-storm"]],"l":0},"70061":{"t":["fire","dragon"],"b":[78,130,111,130,85,100],"m":[[1,"scratch"],[1,"growl"],[5,"ember"],[8,"smokescreen"],[12,"dragon-breath"],[15,"leer"],[17,"metal-claw"],[22,"flame-charge"],[26,"incinerate"],[30,"fury-swipes"],[35,"fire-fang"],[39,"scary-face"],[40,"slash"],[44,"flamethrower"],[48,"dragon-claw"],[55,"shadow-claw"],[60,"air-slash"],[65,"inferno"],[69,"dragon-rush"],[73,"hurricane"],[78,"fire-blast"],[85,"flare-blitz"],[89,"outrage"],[94,"overheat"]],"l":0},"70062":{"t":["fire","flying"],"b":[78,104,78,159,115,100],"m":[[1,"scratch"],[1,"growl"],[6,"ember"],[8,"smokescreen"],[12,"dragon-breath"],[15,"leer"],[16,"metal-claw"],[21,"incinerate"],[26,"fury-swipes"],[30,"slash"],[34,"flamethrower"],[39,"scary-face"],[50,"air-slash"],[55,"shadow-claw"],[65,"inferno"],[69,"hurricane"],[73,"fire-blast"],[85,"overheat"]],"l":0},"70091":{"t":["water"],"b":[79,103,120,135,115,78],"m":[[0,"flash-cannon"],[1,"tail-whip"],[5,"tackle"],[6,"withdraw"],[10,"water-gun"],[14,"rapid-spin"],[19,"bite"],[20,"protect"],[24,"water-pulse"],[25,"rain-dance"],[28,"bubble-beam"],[32,"aqua-tail"],[35,"shell-smash"],[37,"headbutt"],[42,"iron-defense"],[56,"hydro-pump"],[76,"skull-bash"]],"l":0},"70151":{"t":["bug","poison"],"b":[65,150,40,15,80,145],"m":[[0,"fury-attack"],[1,"string-shot"],[4,"poison-sting"],[7,"harden"],[8,"twineedle"],[13,"bug-bite"],[14,"laser-focus"],[18,"pursuit"],[20,"focus-energy"],[26,"assurance"],[29,"toxic-spikes"],[30,"u-turn"],[35,"x-scissor"],[38,"agility"],[40,"poison-jab"],[41,"endeavor"],[55,"outrage"]],"l":0},"70181":{"t":["normal","flying"],"b":[83,80,80,135,80,121],"m":[[1,"tackle"],[5,"sand-attack"],[9,"gust"],[9,"mirror-move"],[15,"swift"],[17,"whirlwind"],[22,"twister"],[27,"feather-dance"],[29,"razor-wind"],[32,"agility"],[44,"roost"],[45,"fly"],[50,"tailwind"],[62,"air-slash"],[66,"hurricane"]],"l":0},"70651":{"t":["psychic"],"b":[55,50,65,175,105,150],"m":[[1,"confusion"],[1,"teleport"],[5,"psybeam"],[6,"disable"],[10,"reflect"],[13,"flash"],[15,"ally-switch"],[15,"psywave"],[16,"kinesis"],[20,"night-shade"],[23,"miracle-eye"],[25,"recover"],[26,"substitute"],[30,"psyshock"],[33,"telekinesis"],[35,"psychic"],[40,"role-play"],[46,"trick"],[50,"calm-mind"],[55,"future-sight"]],"l":0},"70801":{"t":["water","psychic"],"b":[95,75,180,130,80,30],"m":[[0,"withdraw"],[1,"tackle"],[1,"curse"],[3,"growl"],[6,"water-gun"],[9,"yawn"],[12,"confusion"],[15,"disable"],[16,"chilling-water"],[20,"psybeam"],[25,"bubble-beam"],[27,"amnesia"],[30,"headbutt"],[30,"rest"],[33,"slack-off"],[34,"psychic-noise"],[38,"psyshock"],[41,"psych-up"],[43,"surf"],[46,"rain-dance"],[48,"psychic"],[51,"heal-pulse"],[56,"hydro-pump"],[76,"future-sight"]],"l":0},"70941":{"t":["ghost","poison"],"b":[60,65,80,170,95,130],"m":[[1,"lick"],[5,"smog"],[8,"mean-look"],[9,"confuse-ray"],[14,"hypnosis"],[16,"spite"],[19,"poison-gas"],[20,"curse"],[23,"payback"],[27,"shadow-punch"],[32,"will-o-wisp"],[37,"acid-spray"],[41,"venoshock"],[45,"toxic"],[47,"nightmare"],[50,"hex"],[54,"destiny-bond"],[55,"night-shade"],[59,"sucker-punch"],[63,"dark-pulse"],[65,"dream-eater"],[68,"sludge-bomb"],[73,"sludge-wave"],[77,"shadow-ball"]],"l":0},"71001":{"t":["ghost","grass"],"b":[44,66,70,44,55,56],"m":[[1,"astonish"],[1,"trick-or-treat"],[5,"shadow-sneak"],[10,"confuse-ray"],[15,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[23,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[37,"shadow-ball"],[40,"trick"],[44,"pain-split"]],"l":0},"71002":{"t":["ghost","grass"],"b":[54,66,70,44,55,46],"m":[[1,"astonish"],[1,"trick-or-treat"],[5,"shadow-sneak"],[9,"confuse-ray"],[14,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[23,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[37,"shadow-ball"],[40,"trick"],[44,"pain-split"]],"l":0},"71003":{"t":["ghost","grass"],"b":[59,66,70,44,55,41],"m":[[1,"astonish"],[1,"trick-or-treat"],[6,"shadow-sneak"],[10,"confuse-ray"],[14,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[24,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[36,"shadow-ball"],[40,"trick"],[44,"pain-split"]],"l":0},"71101":{"t":["ghost","grass"],"b":[55,85,122,58,75,99],"m":[[1,"astonish"],[1,"trick-or-treat"],[5,"shadow-sneak"],[9,"confuse-ray"],[14,"razor-leaf"],[16,"leech-seed"],[19,"hex"],[23,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[37,"shadow-ball"],[40,"trick"],[44,"pain-split"],[48,"phantom-force"],[68,"power-whip"],[85,"explosion"]],"l":0},"71102":{"t":["ghost","grass"],"b":[75,95,122,58,75,69],"m":[[1,"astonish"],[1,"trick-or-treat"],[6,"shadow-sneak"],[10,"confuse-ray"],[14,"razor-leaf"],[16,"leech-seed"],[20,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[36,"shadow-ball"],[40,"trick"],[44,"pain-split"],[48,"phantom-force"],[68,"power-whip"],[85,"explosion"]],"l":0},"71103":{"t":["ghost","grass"],"b":[85,100,122,58,75,54],"m":[[1,"astonish"],[1,"trick-or-treat"],[6,"shadow-sneak"],[10,"confuse-ray"],[14,"razor-leaf"],[16,"leech-seed"],[20,"bullet-seed"],[24,"scary-face"],[28,"worry-seed"],[32,"seed-bomb"],[36,"shadow-ball"],[40,"trick"],[44,"pain-split"],[48,"phantom-force"],[68,"power-whip"],[85,"explosion"]],"l":0},"71151":{"t":["normal"],"b":[105,125,100,60,100,100],"m":[[1,"pound"],[1,"tail-whip"],[1,"leer"],[4,"growl"],[6,"comet-punch"],[8,"fake-out"],[12,"bite"],[16,"stomp"],[20,"focus-energy"],[24,"headbutt"],[29,"sucker-punch"],[34,"mega-punch"],[38,"crunch"],[40,"endure"],[44,"reversal"],[49,"body-slam"],[54,"take-down"],[65,"outrage"],[85,"last-resort"],[85,"mega-kick"],[90,"skull-bash"]],"l":0},"71271":{"t":["bug","flying"],"b":[65,155,120,65,90,105],"m":[[1,"vice-grip"],[1,"harden"],[4,"focus-energy"],[12,"seismic-toss"],[16,"fury-cutter"],[21,"bug-bite"],[25,"brick-break"],[29,"wing-attack"],[34,"double-hit"],[39,"x-scissor"],[40,"swords-dance"],[43,"strength"],[47,"drill-peck"],[48,"guillotine"],[52,"submission"],[64,"thrash"],[84,"superpower"],[88,"brave-bird"]],"l":0},"71301":{"t":["water","dark"],"b":[95,155,109,70,130,81],"m":[[1,"splash"],[4,"whirlpool"],[6,"leer"],[9,"ice-fang"],[13,"dragon-rage"],[16,"scary-face"],[17,"brine"],[22,"tackle"],[27,"bite"],[28,"rain-dance"],[31,"waterfall"],[35,"crunch"],[36,"dragon-dance"],[40,"flail"],[45,"dragon-tail"],[49,"aqua-tail"],[54,"bounce"],[59,"hyper-beam"],[72,"outrage"],[85,"thrash"]],"l":0},"71421":{"t":["rock","flying"],"b":[80,135,85,70,95,150],"m":[[1,"ancient-power"],[6,"bite"],[11,"thunder-fang"],[15,"ice-fang"],[15,"scary-face"],[19,"fire-fang"],[24,"supersonic"],[25,"roar"],[29,"wing-attack"],[33,"smack-down"],[37,"rock-tomb"],[42,"rock-slide"],[47,"rock-blast"],[50,"agility"],[51,"crunch"],[55,"iron-head"],[60,"take-down"],[65,"fly"],[69,"hyper-beam"],[73,"giga-impact"],[78,"stone-edge"],[85,"sky-attack"]],"l":0},"71501":{"t":["psychic","fighting"],"b":[106,190,100,154,100,130],"m":[[1,"disable"],[1,"confusion"],[1,"life-dew"],[1,"teleport"],[1,"laser-focus"],[6,"swift"],[11,"confuse-ray"],[15,"ancient-power"],[19,"psycho-cut"],[22,"psych-up"],[24,"safeguard"],[29,"miracle-eye"],[32,"amnesia"],[36,"aura-sphere"],[41,"sky-uppercut"],[48,"psychic"],[56,"power-swap"],[56,"guard-swap"],[64,"mist"],[68,"psystrike"],[77,"barrier"],[80,"recover"],[85,"close-combat"],[88,"agility"],[90,"future-sight"],[93,"me-first"],[99,"calm-mind"]],"l":1},"71502":{"t":["psychic"],"b":[106,150,70,194,120,140],"m":[[1,"disable"],[1,"confusion"],[1,"life-dew"],[1,"teleport"],[1,"laser-focus"],[5,"swift"],[10,"confuse-ray"],[15,"ancient-power"],[19,"psycho-cut"],[22,"psych-up"],[23,"psybeam"],[24,"safeguard"],[29,"miracle-eye"],[30,"psychic-noise"],[32,"amnesia"],[35,"psyshock"],[40,"aura-sphere"],[48,"psychic"],[56,"power-swap"],[56,"guard-swap"],[64,"mist"],[68,"psystrike"],[77,"barrier"],[80,"recover"],[88,"future-sight"],[88,"agility"],[93,"me-first"],[99,"calm-mind"]],"l":1},"71811":{"t":["electric","dragon"],"b":[90,95,105,165,110,45],"m":[[1,"tackle"],[1,"growl"],[6,"thunder-shock"],[10,"thunder-wave"],[11,"cotton-spore"],[15,"thunder-punch"],[16,"charge"],[20,"charge-beam"],[24,"electroweb"],[28,"shock-wave"],[33,"take-down"],[38,"electro-ball"],[42,"confuse-ray"],[46,"cotton-guard"],[46,"dragon-breath"],[51,"volt-switch"],[56,"power-gem"],[57,"light-screen"],[60,"signal-beam"],[64,"discharge"],[69,"thunderbolt"],[73,"dazzling-gleam"],[77,"dragon-pulse"],[82,"thunder"],[87,"zap-cannon"],[92,"fire-punch"]],"l":0},"72001":{"t":["psychic","dark"],"b":[80,160,60,170,130,80],"m":[[1,"confusion"],[1,"destiny-bond"],[1,"ally-switch"],[6,"astonish"],[10,"trick"],[10,"magic-coat"],[15,"light-screen"],[19,"psybeam"],[25,"skill-swap"],[29,"guard-split"],[29,"power-split"],[30,"psychic-noise"],[35,"psyshock"],[40,"phantom-force"],[50,"trick-room"],[50,"wonder-room"],[50,"dark-pulse"],[65,"hyperspace-fury"],[68,"nasty-plot"],[75,"hyperspace-hole"],[85,"psychic"],[89,"future-sight"]],"l":1},"72081":{"t":["steel","ground"],"b":[75,125,230,55,95,30],"m":[[1,"bind"],[1,"harden"],[1,"mud-sport"],[6,"tackle"],[8,"autotomize"],[8,"rock-polish"],[10,"rock-throw"],[15,"rock-tomb"],[16,"curse"],[20,"dragon-breath"],[24,"screech"],[24,"mud-slap"],[28,"gyro-ball"],[32,"stealth-rock"],[33,"bulldoze"],[38,"rock-slide"],[40,"sandstorm"],[42,"stomping-tantrum"],[46,"rock-blast"],[51,"iron-head"],[56,"drill-run"],[60,"slam"],[60,"magnet-rise"],[64,"crunch"],[69,"earthquake"],[74,"iron-tail"],[78,"stone-edge"],[85,"double-edge"],[89,"thunder-fang"],[93,"ice-fang"],[97,"fire-fang"]],"l":0},"72121":{"t":["bug","steel"],"b":[70,150,140,65,100,75],"m":[[1,"leer"],[1,"vacuum-wave"],[6,"quick-attack"],[11,"fury-cutter"],[15,"bullet-punch"],[16,"double-team"],[19,"pursuit"],[24,"metal-claw"],[28,"focus-energy"],[29,"wing-attack"],[32,"iron-defense"],[32,"agility"],[33,"pounce"],[37,"bug-bite"],[42,"double-hit"],[44,"swords-dance"],[44,"laser-focus"],[47,"steel-wing"],[51,"u-turn"],[55,"lunge"],[60,"dual-wingbeat"],[65,"iron-head"],[69,"night-slash"]],"l":0},"72141":{"t":["bug","fighting"],"b":[80,185,115,40,105,75],"m":[[1,"tackle"],[1,"leer"],[5,"arm-thrust"],[10,"night-slash"],[10,"endure"],[15,"bullet-seed"],[19,"fury-attack"],[23,"fury-cutter"],[25,"counter"],[28,"pounce"],[33,"aerial-ace"],[37,"low-kick"],[41,"bug-bite"],[46,"chip-away"],[50,"swords-dance"],[51,"skitter-smack"],[55,"brick-break"],[59,"lunge"],[64,"take-down"],[69,"throat-chop"],[73,"thrash"],[80,"megahorn"],[85,"close-combat"]],"l":0},"72291":{"t":["dark","fire"],"b":[75,90,90,140,90,115],"m":[[1,"leer"],[1,"ember"],[4,"howl"],[8,"smog"],[13,"roar"],[15,"payback"],[19,"snarl"],[20,"taunt"],[20,"odor-sleuth"],[23,"incinerate"],[28,"beat-up"],[33,"burning-jealousy"],[35,"torment"],[37,"dark-pulse"],[37,"embargo"],[45,"heat-wave"],[52,"nasty-plot"],[56,"thunder-fang"],[65,"inferno"],[70,"fire-blast"],[85,"overheat"]],"l":0},"72481":{"t":["rock","dark"],"b":[100,164,150,95,120,71],"m":[[1,"tackle"],[1,"leer"],[5,"rock-throw"],[10,"payback"],[12,"scary-face"],[15,"bite"],[19,"chip-away"],[21,"screech"],[23,"mud-slap"],[28,"mud-shot"],[30,"iron-defense"],[33,"sand-tomb"],[37,"bulldoze"],[42,"knock-off"],[47,"rock-slide"],[47,"sandstorm"],[51,"stomping-tantrum"],[55,"crunch"],[60,"rock-blast"],[65,"dig"],[69,"foul-play"],[73,"hyper-beam"],[78,"giga-impact"],[83,"earthquake"],[87,"stone-edge"],[91,"thrash"],[94,"thunder-fang"],[97,"ice-fang"],[100,"fire-fang"]],"l":0},"72541":{"t":["grass","dragon"],"b":[70,110,75,145,85,145],"m":[[1,"pound"],[1,"leer"],[6,"leafage"],[11,"mega-drain"],[12,"detect"],[15,"quick-guard"],[15,"magical-leaf"],[20,"pursuit"],[25,"assurance"],[25,"agility"],[29,"leaf-blade"],[33,"giga-drain"],[35,"double-team"],[38,"slam"],[42,"screech"],[43,"energy-ball"],[47,"dual-chop"],[49,"endeavor"],[51,"fury-cutter"],[56,"dragon-pulse"],[61,"x-scissor"],[65,"leaf-storm"],[70,"night-slash"],[83,"draco-meteor"]],"l":0},"72571":{"t":["fire","fighting"],"b":[80,160,80,130,80,100],"m":[[1,"scratch"],[1,"growl"],[5,"ember"],[10,"flame-charge"],[12,"detect"],[15,"sand-attack"],[15,"double-kick"],[19,"peck"],[23,"low-sweep"],[28,"aerial-ace"],[33,"slash"],[33,"feather-dance"],[35,"focus-energy"],[37,"flame-burst"],[41,"flamethrower"],[41,"mirror-move"],[42,"bulk-up"],[46,"brick-break"],[50,"bounce"],[54,"blaze-kick"],[59,"reversal"],[64,"sky-uppercut"],[68,"fire-blast"],[85,"overheat"],[88,"flare-blitz"],[92,"brave-bird"],[96,"close-combat"],[100,"high-jump-kick"]],"l":0},"72601":{"t":["water","ground"],"b":[100,150,110,95,110,70],"m":[[1,"tackle"],[1,"growl"],[5,"water-gun"],[9,"rock-smash"],[12,"protect"],[12,"foresight"],[14,"mud-slap"],[17,"bide"],[19,"rock-throw"],[20,"mud-sport"],[23,"mud-shot"],[27,"chilling-water"],[32,"flip-turn"],[35,"amnesia"],[37,"bulldoze"],[41,"supersonic"],[45,"rock-slide"],[49,"screech"],[50,"dig"],[55,"waterfall"],[56,"endeavor"],[59,"take-down"],[63,"liquidation"],[68,"high-horsepower"],[73,"hammer-arm"],[77,"earthquake"]],"l":0},"72821":{"t":["psychic","fairy"],"b":[68,85,65,165,135,100],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[11,"hypnosis"],[14,"lucky-chant"],[15,"draining-kiss"],[15,"teleport"],[19,"magical-leaf"],[23,"life-dew"],[24,"psybeam"],[28,"wish"],[28,"charm"],[29,"imprison"],[31,"dazzling-gleam"],[35,"calm-mind"],[42,"psychic"],[43,"heal-pulse"],[44,"captivate"],[49,"moonblast"],[65,"dream-eater"],[69,"future-sight"]],"l":0},"73021":{"t":["dark","ghost"],"b":[50,85,125,85,115,20],"m":[[1,"scratch"],[1,"leer"],[4,"foresight"],[5,"astonish"],[10,"confuse-ray"],[12,"fake-out"],[15,"shadow-sneak"],[15,"disable"],[18,"detect"],[19,"fling"],[23,"payback"],[24,"punishment"],[28,"thief"],[30,"quash"],[33,"hex"],[36,"mean-look"],[37,"night-shade"],[41,"fury-swipes"],[46,"knock-off"],[51,"lash-out"],[55,"throat-chop"],[59,"shadow-claw"],[64,"power-gem"],[69,"zen-headbutt"],[73,"shadow-ball"],[77,"phantom-force"],[82,"foul-play"],[87,"poltergeist"]],"l":0},"73031":{"t":["steel","fairy"],"b":[50,147,125,55,95,50],"m":[[1,"growl"],[1,"astonish"],[5,"fairy-wind"],[8,"baton-pass"],[12,"bite"],[16,"stockpile"],[16,"spit-up"],[16,"swallow"],[17,"draining-kiss"],[22,"vice-grip"],[24,"iron-defense"],[26,"sucker-punch"],[30,"crunch"],[32,"sweet-scent"],[35,"flash-cannon"],[40,"iron-head"],[40,"taunt"],[44,"fake-tears"],[48,"play-rough"]],"l":0},"73061":{"t":["steel"],"b":[70,140,230,60,80,50],"m":[[1,"tackle"],[1,"harden"],[6,"mud-slap"],[10,"metal-claw"],[12,"roar"],[14,"rock-tomb"],[19,"headbutt"],[20,"protect"],[24,"rock-slide"],[28,"iron-head"],[32,"rock-blast"],[35,"metal-sound"],[40,"take-down"],[48,"autotomize"],[60,"iron-tail"],[64,"iron-defense"],[65,"stone-edge"],[72,"heavy-slam"],[85,"double-edge"],[88,"metal-burst"],[90,"head-smash"]],"l":0},"73081":{"t":["fighting","psychic"],"b":[60,140,85,80,85,100],"m":[[1,"confusion"],[1,"work-up"],[1,"bide"],[4,"meditate"],[6,"pound"],[9,"detect"],[11,"low-kick"],[12,"endure"],[15,"low-sweep"],[20,"swagger"],[20,"hidden-power"],[23,"calm-mind"],[25,"psybeam"],[25,"mind-reader"],[30,"zen-headbutt"],[31,"psych-up"],[33,"acupressure"],[36,"power-trick"],[39,"reversal"],[45,"fire-punch"],[47,"recover"],[50,"ice-punch"],[53,"counter"],[55,"thunder-punch"],[59,"axe-kick"],[79,"high-jump-kick"]],"l":0},"73101":{"t":["electric"],"b":[70,75,80,135,80,135],"m":[[1,"tackle"],[4,"leer"],[5,"thunder-wave"],[8,"howl"],[13,"spark"],[16,"odor-sleuth"],[18,"charge-beam"],[22,"electro-ball"],[26,"shock-wave"],[30,"roar"],[31,"bite"],[36,"volt-switch"],[40,"discharge"],[42,"charge"],[46,"fire-fang"],[56,"thunder"],[60,"electric-terrain"]],"l":0},"73191":{"t":["water","dark"],"b":[70,140,70,110,65,105],"m":[[1,"leer"],[1,"aqua-jet"],[5,"rage"],[8,"focus-energy"],[10,"poison-fang"],[12,"scary-face"],[15,"water-pulse"],[19,"brine"],[23,"assurance"],[24,"screech"],[28,"ice-fang"],[28,"swagger"],[33,"slash"],[37,"dark-pulse"],[40,"agility"],[41,"waterfall"],[46,"crunch"],[51,"liquidation"],[55,"take-down"],[56,"taunt"],[65,"hydro-pump"],[85,"skull-bash"]],"l":0},"73231":{"t":["fire","ground"],"b":[70,120,100,145,105,20],"m":[[0,"rock-slide"],[1,"growl"],[5,"tackle"],[8,"focus-energy"],[9,"ember"],[13,"bulldoze"],[18,"magnitude"],[19,"amnesia"],[23,"incinerate"],[27,"flame-burst"],[29,"curse"],[31,"lava-plume"],[36,"earth-power"],[39,"yawn"],[41,"take-down"],[45,"flamethrower"],[49,"heat-wave"],[59,"fissure"],[65,"fire-blast"],[85,"double-edge"],[89,"overheat"],[94,"eruption"]],"l":0},"73341":{"t":["dragon","fairy"],"b":[75,110,110,110,105,80],"m":[[1,"growl"],[1,"peck"],[6,"astonish"],[8,"mist"],[11,"disarming-voice"],[15,"fury-attack"],[19,"acrobatics"],[20,"natural-gift"],[24,"safeguard"],[24,"swift"],[26,"refresh"],[29,"aerial-ace"],[30,"dragon-dance"],[30,"mirror-move"],[32,"cotton-guard"],[33,"dragon-breath"],[37,"sing"],[42,"facade"],[47,"dual-wingbeat"],[50,"perish-song"],[51,"tera-blast"],[55,"take-down"],[60,"moonblast"],[65,"fly"],[69,"dragon-pulse"],[74,"hurricane"],[85,"outrage"],[89,"brave-bird"],[93,"draco-meteor"],[98,"sky-attack"]],"l":0},"73541":{"t":["ghost"],"b":[64,165,75,93,83,75],"m":[[1,"astonish"],[4,"screech"],[7,"night-shade"],[10,"spite"],[16,"will-o-wisp"],[19,"pain-split"],[21,"shadow-sneak"],[26,"curse"],[30,"shadow-ball"],[34,"shadow-claw"],[34,"role-play"],[34,"embargo"],[39,"knock-off"],[42,"snatch"],[44,"sucker-punch"],[46,"trick"],[46,"grudge"],[53,"phantom-force"],[65,"poltergeist"]],"l":0},"73591":{"t":["dark"],"b":[65,150,60,115,60,115],"m":[[1,"leer"],[1,"quick-attack"],[5,"double-team"],[10,"knock-off"],[15,"detect"],[20,"taunt"],[25,"slash"],[30,"night-slash"],[35,"throat-chop"],[35,"focus-energy"],[40,"psycho-cut"],[41,"me-first"],[45,"swords-dance"],[45,"foul-play"],[55,"perish-song"],[65,"future-sight"]],"l":0},"73621":{"t":["ice"],"b":[80,120,80,120,80,100],"m":[[1,"astonish"],[5,"powder-snow"],[5,"leer"],[10,"headbutt"],[10,"double-team"],[15,"avalanche"],[20,"protect"],[23,"freeze-dry"],[30,"icicle-spear"],[35,"ice-spinner"],[40,"ice-beam"],[44,"bite"],[45,"hail"],[47,"snowscape"],[55,"crunch"],[61,"sheer-cold"],[68,"blizzard"]],"l":0},"73731":{"t":["dragon","flying"],"b":[95,145,130,120,90,120],"m":[[0,"fly"],[1,"leer"],[4,"rage"],[8,"ember"],[13,"bite"],[18,"dragon-breath"],[20,"scary-face"],[22,"dragon-tail"],[26,"headbutt"],[30,"protect"],[31,"crunch"],[36,"dragon-claw"],[40,"zen-headbutt"],[46,"focus-energy"],[55,"flamethrower"],[65,"thunder-fang"],[75,"outrage"],[85,"double-edge"]],"l":0},"73761":{"t":["steel","psychic"],"b":[80,145,150,105,110,110],"m":[[1,"confusion"],[6,"tackle"],[10,"zen-headbutt"],[12,"magnet-rise"],[14,"metal-claw"],[19,"gyro-ball"],[24,"flash-cannon"],[28,"pursuit"],[29,"miracle-eye"],[32,"take-down"],[37,"iron-head"],[42,"scary-face"],[45,"psychic-fangs"],[52,"meteor-mash"],[62,"iron-defense"],[65,"hammer-arm"],[72,"agility"],[82,"hyper-beam"],[87,"future-sight"]],"l":0},"73801":{"t":["dragon","psychic"],"b":[80,100,120,140,150,110],"m":[[1,"charm"],[1,"stored-power"],[1,"safeguard"],[4,"water-sport"],[5,"psywave"],[5,"helping-hand"],[10,"recover"],[13,"refresh"],[15,"breaking-swipe"],[20,"confusion"],[20,"tailwind"],[25,"dragon-breath"],[30,"wish"],[30,"psyshock"],[35,"mist-ball"],[45,"dragon-pulse"],[50,"heal-pulse"],[55,"reflect-type"],[65,"guard-split"],[65,"outrage"],[70,"healing-wish"],[75,"psycho-shift"],[85,"future-sight"],[90,"draco-meteor"]],"l":1},"73811":{"t":["dragon","psychic"],"b":[80,130,100,160,120,110],"m":[[1,"dragon-dance"],[1,"stored-power"],[1,"safeguard"],[1,"heal-block"],[4,"protect"],[5,"psywave"],[5,"helping-hand"],[10,"recover"],[13,"refresh"],[15,"breaking-swipe"],[20,"confusion"],[20,"tailwind"],[25,"dragon-breath"],[30,"ally-switch"],[30,"psychic-noise"],[35,"psyshock"],[36,"telekinesis"],[40,"luster-purge"],[45,"dragon-pulse"],[50,"heal-pulse"],[55,"simple-beam"],[65,"power-split"],[65,"future-sight"],[70,"memento"],[75,"psycho-shift"],[85,"draco-meteor"]],"l":1},"73821":{"t":["water"],"b":[100,150,90,180,160,90],"m":[[1,"scary-face"],[1,"ancient-power"],[5,"water-pulse"],[9,"body-slam"],[14,"aqua-tail"],[18,"calm-mind"],[27,"muddy-water"],[36,"ice-beam"],[45,"sheer-cold"],[50,"rest"],[54,"aqua-ring"],[56,"origin-pulse"],[76,"double-edge"],[90,"water-spout"]],"l":1},"73831":{"t":["ground","fire"],"b":[100,180,160,150,90,90],"m":[[1,"scary-face"],[1,"mud-shot"],[6,"ancient-power"],[10,"lava-plume"],[15,"earth-power"],[18,"bulk-up"],[20,"slash"],[40,"earthquake"],[45,"fissure"],[54,"rest"],[60,"hammer-arm"],[66,"heat-crash"],[72,"fire-blast"],[85,"solar-beam"],[89,"precipice-blades"],[93,"eruption"]],"l":1},"73841":{"t":["dragon","flying"],"b":[105,180,100,180,100,115],"m":[[1,"scary-face"],[1,"twister"],[6,"ancient-power"],[10,"air-slash"],[14,"crunch"],[18,"dragon-dance"],[19,"dragon-tail"],[24,"dragon-claw"],[28,"extreme-speed"],[36,"dragon-pulse"],[45,"hyper-voice"],[54,"rest"],[63,"fly"],[72,"hurricane"],[85,"dragon-ascent"],[90,"outrage"],[94,"draco-meteor"],[98,"hyper-beam"]],"l":1},"74281":{"t":["normal","fighting"],"b":[65,136,94,54,96,135],"m":[[0,"return"],[1,"pound"],[1,"splash"],[1,"foresight"],[1,"frustration"],[4,"defense-curl"],[6,"endure"],[8,"baby-doll-eyes"],[12,"after-you"],[15,"cut"],[20,"double-kick"],[24,"charm"],[28,"baton-pass"],[30,"facade"],[35,"mega-punch"],[36,"agility"],[40,"entrainment"],[40,"drain-punch"],[44,"flatter"],[48,"bounce"],[52,"healing-wish"],[65,"jump-kick"],[85,"mega-kick"],[90,"high-jump-kick"]],"l":0},"74451":{"t":["dragon","ground"],"b":[108,170,115,120,95,92],"m":[[1,"sand-tomb"],[6,"tackle"],[6,"sand-attack"],[10,"dragon-rage"],[14,"dragon-breath"],[19,"dragon-tail"],[24,"bulldoze"],[28,"bite"],[32,"stomping-tantrum"],[37,"scale-shot"],[41,"crunch"],[45,"slash"],[50,"dragon-claw"],[55,"dig"],[62,"sandstorm"],[62,"dual-chop"],[66,"earthquake"],[72,"take-down"],[77,"fire-fang"],[82,"dragon-rush"],[86,"outrage"]],"l":0},"74481":{"t":["fighting","steel"],"b":[70,145,88,140,70,112],"m":[[1,"quick-attack"],[1,"endure"],[1,"foresight"],[8,"metal-claw"],[12,"counter"],[15,"power-up-punch"],[16,"work-up"],[16,"laser-focus"],[19,"low-kick"],[23,"low-sweep"],[24,"calm-mind"],[24,"nasty-plot"],[28,"metal-sound"],[28,"screech"],[30,"brick-break"],[32,"quick-guard"],[35,"flash-cannon"],[37,"me-first"],[39,"bone-rush"],[40,"swords-dance"],[43,"dark-pulse"],[44,"heal-pulse"],[44,"helping-hand"],[48,"meteor-mash"],[48,"copycat"],[52,"final-gambit"],[53,"dragon-pulse"],[58,"reversal"],[62,"extreme-speed"],[66,"aura-sphere"],[71,"iron-tail"],[85,"focus-blast"],[89,"close-combat"]],"l":0},"74601":{"t":["grass","ice"],"b":[90,132,105,132,105,30],"m":[[1,"leer"],[1,"powder-snow"],[5,"leafage"],[10,"mist"],[13,"grass-whistle"],[15,"trailblaze"],[20,"grassy-glide"],[25,"magical-leaf"],[29,"avalanche"],[30,"swagger"],[33,"ice-punch"],[35,"ingrain"],[38,"giga-drain"],[42,"bullet-seed"],[46,"icicle-spear"],[51,"seed-bomb"],[56,"sheer-cold"],[56,"ice-spinner"],[60,"blizzard"],[70,"wood-hammer"],[85,"leaf-storm"]],"l":0},"74751":{"t":["psychic","fighting"],"b":[68,165,95,65,115,110],"m":[[1,"growl"],[1,"disarming-voice"],[3,"double-team"],[6,"confusion"],[9,"helping-hand"],[11,"hypnosis"],[14,"lucky-chant"],[15,"teleport"],[16,"draining-kiss"],[20,"feint"],[23,"life-dew"],[25,"fury-cutter"],[28,"protect"],[28,"charm"],[29,"imprison"],[30,"psybeam"],[33,"calm-mind"],[34,"reversal"],[35,"swords-dance"],[38,"low-kick"],[43,"low-sweep"],[48,"magical-leaf"],[49,"heal-pulse"],[50,"leaf-blade"],[52,"aerial-ace"],[56,"false-swipe"],[56,"wide-guard"],[56,"quick-guard"],[61,"slash"],[65,"dream-eater"],[66,"dazzling-gleam"],[70,"brick-break"],[74,"zen-headbutt"],[79,"close-combat"],[85,"night-slash"]],"l":0},"75311":{"t":["normal","fairy"],"b":[103,60,126,80,126,50],"m":[[1,"pound"],[1,"play-nice"],[5,"disarming-voice"],[9,"baby-doll-eyes"],[9,"refresh"],[12,"helping-hand"],[15,"hidden-power"],[16,"growl"],[20,"double-slap"],[21,"attract"],[24,"life-dew"],[25,"draining-kiss"],[28,"after-you"],[29,"zen-headbutt"],[33,"secret-power"],[36,"simple-beam"],[38,"mega-punch"],[43,"take-down"],[44,"heal-pulse"],[47,"dazzling-gleam"],[51,"hyper-voice"],[52,"entrainment"],[56,"misty-terrain"],[56,"moonblast"],[85,"last-resort"]],"l":0},"77191":{"t":["rock","fairy"],"b":[50,160,110,160,110,110],"m":[[1,"tackle"],[1,"harden"],[5,"sharpen"],[7,"guard-split"],[12,"reflect"],[14,"smack-down"],[19,"draining-kiss"],[23,"flail"],[28,"ancient-power"],[33,"dazzling-gleam"],[35,"rock-polish"],[42,"light-screen"],[45,"play-rough"],[46,"trick-room"],[49,"rock-slide"],[56,"skill-swap"],[63,"power-gem"],[68,"diamond-storm"],[70,"stealth-rock"],[70,"safeguard"],[77,"moonblast"],[85,"meteor-beam"]],"l":1},"90025":{"t":["electric"],"b":[35,55,40,50,50,90],"m":[[4,"thunder-wave"],[5,"growl"],[8,"quick-attack"],[8,"double-team"],[12,"double-kick"],[17,"electro-ball"],[22,"spark"],[24,"agility"],[26,"swift"],[30,"slam"],[35,"discharge"],[40,"thunderbolt"],[40,"light-screen"],[56,"iron-tail"],[65,"thunder"]],"l":0},"90125":{"t":["electric","ice"],"b":[45,60,50,70,60,95],"m":[[1,"thunder-shock"],[5,"powder-snow"],[9,"thunder-wave"],[14,"quick-attack"],[19,"electro-ball"],[23,"icy-wind"],[27,"spark"],[32,"aurora-beam"],[37,"discharge"],[41,"thunderbolt"],[45,"ice-beam"],[60,"iron-tail"],[65,"thunder"],[69,"blizzard"]],"l":0},"90225":{"t":["electric"],"b":[35,55,40,50,50,90],"m":[[4,"thunder-wave"],[5,"growl"],[8,"double-team"],[9,"quick-attack"],[13,"double-kick"],[17,"electro-ball"],[22,"spark"],[24,"agility"],[27,"swift"],[31,"slam"],[35,"discharge"],[40,"thunderbolt"],[40,"light-screen"],[56,"iron-tail"],[65,"thunder"]],"l":0}},"moves":{"vine-whip":{"t":"grass","c":"p","p":45,"a":99.0909090909091},"growl":{"t":"normal","c":"x","p":0,"a":100},"pin-missile":{"t":"bug","c":"p","p":77.49999999999999,"a":93.18181818181819},"leech-seed":{"t":"grass","c":"x","p":0,"a":90},"rollout":{"t":"rock","c":"p","p":30,"a":100},"take-down":{"t":"normal","c":"p","p":90,"a":90.9090909090909},"bite":{"t":"dark","c":"p","p":60,"a":96.36363636363636},"wood-hammer":{"t":"grass","c":"p","p":120,"a":85.45454545454545},"seed-bomb":{"t":"grass","c":"p","p":80,"a":92.72727272727272},"pain-split":{"t":"normal","c":"x","p":0,"a":100},"mud-shot":{"t":"ground","c":"s","p":55,"a":97.27272727272727},"body-slam":{"t":"normal","c":"p","p":85,"a":91.81818181818181},"spiky-shield":{"t":"grass","c":"x","p":0,"a":100},"bulk-up":{"t":"fighting","c":"x","p":0,"a":100},"giga-impact":{"t":"normal","c":"p","p":90,"a":90.9090909090909},"ember":{"t":"fire","c":"s","p":40,"a":100},"scratch":{"t":"normal","c":"p","p":40,"a":100},"tail-whip":{"t":"normal","c":"x","p":0,"a":100},"flame-charge":{"t":"fire","c":"p","p":50,"a":98.18181818181819},"howl":{"t":"normal","c":"x","p":0,"a":100},"fire-spin":{"t":"fire","c":"s","p":35,"a":100},"psyshock":{"t":"psychic","c":"s","p":80,"a":92.72727272727272},"light-screen":{"t":"psychic","c":"x","p":0,"a":100},"psychic":{"t":"psychic","c":"s","p":90,"a":90.9090909090909},"flamethrower":{"t":"fire","c":"s","p":90,"a":90.9090909090909},"psybeam":{"t":"psychic","c":"s","p":65,"a":95.45454545454545},"will-o-wisp":{"t":"fire","c":"x","p":0,"a":85},"fire-blast":{"t":"fire","c":"s","p":110,"a":87.27272727272728},"mystical-fire":{"t":"fire","c":"s","p":75,"a":93.63636363636364},"quick-attack":{"t":"normal","c":"p","p":40,"a":100},"sunny-day":{"t":"fire","c":"x","p":0,"a":100},"pound":{"t":"normal","c":"p","p":40,"a":100},"magic-room":{"t":"psychic","c":"x","p":0,"a":100},"lick":{"t":"ghost","c":"p","p":30,"a":100},"water-gun":{"t":"water","c":"s","p":40,"a":100},"smokescreen":{"t":"normal","c":"x","p":0,"a":100},"water-pulse":{"t":"water","c":"s","p":60,"a":96.36363636363636},"smack-down":{"t":"rock","c":"p","p":50,"a":98.18181818181819},"fling":{"t":"dark","c":"p","p":40,"a":100},"round":{"t":"normal","c":"s","p":60,"a":96.36363636363636},"bounce":{"t":"flying","c":"p","p":85,"a":91.81818181818181},"double-team":{"t":"normal","c":"x","p":0,"a":100},"substitute":{"t":"normal","c":"x","p":0,"a":100},"shadow-sneak":{"t":"ghost","c":"p","p":40,"a":100},"water-shuriken":{"t":"water","c":"s","p":46.49999999999999,"a":98.81818181818181},"spikes":{"t":"ground","c":"x","p":0,"a":100},"hydro-pump":{"t":"water","c":"s","p":110,"a":87.27272727272728},"aerial-ace":{"t":"flying","c":"p","p":60,"a":96.36363636363636},"extrasensory":{"t":"psychic","c":"s","p":80,"a":92.72727272727272},"laser-focus":{"t":"normal","c":"x","p":0,"a":100},"flail":{"t":"normal","c":"p","p":40,"a":100},"leer":{"t":"normal","c":"x","p":0,"a":100},"double-kick":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"mud-slap":{"t":"ground","c":"s","p":20,"a":100},"tackle":{"t":"normal","c":"p","p":40,"a":100},"bulldoze":{"t":"ground","c":"p","p":60,"a":96.36363636363636},"swords-dance":{"t":"normal","c":"x","p":0,"a":100},"super-fang":{"t":"normal","c":"p","p":60,"a":96.36363636363636},"dig":{"t":"ground","c":"p","p":80,"a":92.72727272727272},"earthquake":{"t":"ground","c":"p","p":100,"a":89.0909090909091},"hammer-arm":{"t":"fighting","c":"p","p":100,"a":89.0909090909091},"peck":{"t":"flying","c":"p","p":35,"a":100},"steel-wing":{"t":"steel","c":"p","p":70,"a":94.54545454545455},"tailwind":{"t":"flying","c":"x","p":0,"a":100},"fly":{"t":"flying","c":"p","p":90,"a":90.9090909090909},"agility":{"t":"psychic","c":"x","p":0,"a":100},"brave-bird":{"t":"flying","c":"p","p":120,"a":85.45454545454545},"roost":{"t":"flying","c":"x","p":0,"a":100},"bug-bite":{"t":"bug","c":"p","p":60,"a":96.36363636363636},"stun-spore":{"t":"grass","c":"x","p":0,"a":75},"acrobatics":{"t":"flying","c":"p","p":55,"a":97.27272727272727},"string-shot":{"t":"bug","c":"x","p":0,"a":95},"protect":{"t":"normal","c":"x","p":0,"a":100},"draining-kiss":{"t":"fairy","c":"s","p":50,"a":98.18181818181819},"quiver-dance":{"t":"bug","c":"x","p":0,"a":100},"hurricane":{"t":"flying","c":"s","p":110,"a":87.27272727272728},"gust":{"t":"flying","c":"s","p":40,"a":100},"supersonic":{"t":"normal","c":"x","p":0,"a":55},"bug-buzz":{"t":"bug","c":"s","p":90,"a":90.9090909090909},"safeguard":{"t":"normal","c":"x","p":0,"a":100},"noble-roar":{"t":"normal","c":"x","p":0,"a":100},"fire-fang":{"t":"fire","c":"p","p":65,"a":95.45454545454545},"work-up":{"t":"normal","c":"x","p":0,"a":100},"endeavor":{"t":"normal","c":"p","p":0,"a":100},"headbutt":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"echoed-voice":{"t":"normal","c":"s","p":40,"a":100},"crunch":{"t":"dark","c":"p","p":80,"a":92.72727272727272},"fairy-wind":{"t":"fairy","c":"s","p":40,"a":100},"razor-leaf":{"t":"grass","c":"p","p":55,"a":97.27272727272727},"overheat":{"t":"fire","c":"s","p":130,"a":83.63636363636364},"hyper-voice":{"t":"normal","c":"s","p":90,"a":90.9090909090909},"incinerate":{"t":"fire","c":"s","p":60,"a":96.36363636363636},"magical-leaf":{"t":"grass","c":"s","p":60,"a":96.36363636363636},"grassy-terrain":{"t":"grass","c":"x","p":0,"a":100},"petal-blizzard":{"t":"grass","c":"p","p":90,"a":90.9090909090909},"misty-terrain":{"t":"fairy","c":"x","p":0,"a":100},"wish":{"t":"normal","c":"x","p":0,"a":100},"synthesis":{"t":"grass","c":"x","p":0,"a":100},"moonblast":{"t":"fairy","c":"s","p":95,"a":90},"petal-dance":{"t":"grass","c":"s","p":120,"a":85.45454545454545},"worry-seed":{"t":"grass","c":"x","p":0,"a":100},"solar-beam":{"t":"grass","c":"s","p":120,"a":85.45454545454545},"growth":{"t":"normal","c":"x","p":0,"a":100},"leaf-blade":{"t":"grass","c":"p","p":90,"a":90.9090909090909},"horn-leech":{"t":"grass","c":"p","p":75,"a":93.63636363636364},"double-edge":{"t":"normal","c":"p","p":120,"a":85.45454545454545},"milk-drink":{"t":"normal","c":"x","p":0,"a":100},"circle-throw":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"arm-thrust":{"t":"fighting","c":"p","p":46.49999999999999,"a":98.81818181818181},"taunt":{"t":"dark","c":"x","p":0,"a":100},"parting-shot":{"t":"dark","c":"x","p":0,"a":100},"slash":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"vital-throw":{"t":"fighting","c":"p","p":70,"a":94.54545454545455},"odor-sleuth":{"t":"normal","c":"x","p":0,"a":100},"low-sweep":{"t":"fighting","c":"p","p":65,"a":95.45454545454545},"entrainment":{"t":"normal","c":"x","p":0,"a":100},"night-slash":{"t":"dark","c":"p","p":70,"a":94.54545454545455},"sand-attack":{"t":"ground","c":"x","p":0,"a":100},"baby-doll-eyes":{"t":"fairy","c":"x","p":0,"a":100},"retaliate":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"charm":{"t":"fairy","c":"x","p":0,"a":100},"sucker-punch":{"t":"dark","c":"p","p":70,"a":94.54545454545455},"fake-out":{"t":"normal","c":"p","p":40,"a":100},"disarming-voice":{"t":"fairy","c":"s","p":40,"a":100},"cotton-guard":{"t":"grass","c":"x","p":0,"a":100},"reflect":{"t":"psychic","c":"x","p":0,"a":100},"confusion":{"t":"psychic","c":"s","p":50,"a":98.18181818181819},"fury-cutter":{"t":"bug","c":"p","p":40,"a":100},"role-play":{"t":"psychic","c":"x","p":0,"a":100},"covet":{"t":"normal","c":"p","p":60,"a":96.36363636363636},"imprison":{"t":"psychic","c":"x","p":0,"a":100},"helping-hand":{"t":"normal","c":"x","p":0,"a":100},"autotomize":{"t":"steel","c":"x","p":0,"a":100},"quick-guard":{"t":"fighting","c":"x","p":0,"a":100},"metal-sound":{"t":"steel","c":"x","p":0,"a":85},"power-trick":{"t":"psychic","c":"x","p":0,"a":100},"iron-head":{"t":"steel","c":"p","p":80,"a":92.72727272727272},"iron-defense":{"t":"steel","c":"x","p":0,"a":100},"sweet-kiss":{"t":"fairy","c":"x","p":0,"a":75},"sweet-scent":{"t":"normal","c":"x","p":0,"a":100},"kings-shield":{"t":"steel","c":"x","p":0,"a":100},"attract":{"t":"normal","c":"x","p":0,"a":100},"aromatherapy":{"t":"grass","c":"x","p":0,"a":100},"skill-swap":{"t":"psychic","c":"x","p":0,"a":100},"sacred-sword":{"t":"fighting","c":"p","p":130,"a":83.63636363636364},"calm-mind":{"t":"psychic","c":"x","p":0,"a":100},"play-nice":{"t":"normal","c":"x","p":0,"a":100},"cotton-spore":{"t":"grass","c":"x","p":0,"a":100},"fake-tears":{"t":"dark","c":"x","p":0,"a":100},"psych-up":{"t":"normal","c":"x","p":0,"a":100},"play-rough":{"t":"fairy","c":"p","p":90,"a":90.9090909090909},"energy-ball":{"t":"grass","c":"s","p":90,"a":90.9090909090909},"pluck":{"t":"flying","c":"p","p":60,"a":96.36363636363636},"psycho-cut":{"t":"psychic","c":"p","p":70,"a":94.54545454545455},"wrap":{"t":"normal","c":"p","p":15,"a":100},"switcheroo":{"t":"dark","c":"x","p":0,"a":100},"payback":{"t":"dark","c":"p","p":50,"a":98.18181818181819},"swagger":{"t":"normal","c":"x","p":0,"a":85},"topsy-turvy":{"t":"dark","c":"x","p":0,"a":100},"hypnosis":{"t":"psychic","c":"x","p":0,"a":60},"foul-play":{"t":"dark","c":"p","p":95,"a":90},"sticky-web":{"t":"bug","c":"x","p":0,"a":100},"superpower":{"t":"fighting","c":"p","p":120,"a":85.45454545454545},"withdraw":{"t":"water","c":"x","p":0,"a":100},"razor-shell":{"t":"water","c":"p","p":75,"a":93.63636363636364},"fury-swipes":{"t":"normal","c":"p","p":55.8,"a":97.12727272727273},"shell-smash":{"t":"normal","c":"x","p":0,"a":100},"rock-polish":{"t":"rock","c":"x","p":0,"a":100},"hone-claws":{"t":"dark","c":"x","p":0,"a":100},"ancient-power":{"t":"rock","c":"s","p":60,"a":96.36363636363636},"acid":{"t":"poison","c":"s","p":40,"a":100},"poison-tail":{"t":"poison","c":"p","p":50,"a":98.18181818181819},"dragon-pulse":{"t":"dragon","c":"s","p":85,"a":91.81818181818181},"stone-edge":{"t":"rock","c":"p","p":100,"a":89.0909090909091},"toxic":{"t":"poison","c":"x","p":0,"a":90},"cross-chop":{"t":"fighting","c":"p","p":100,"a":89.0909090909091},"aqua-tail":{"t":"water","c":"p","p":90,"a":90.9090909090909},"aura-sphere":{"t":"fighting","c":"s","p":80,"a":92.72727272727272},"sludge-bomb":{"t":"poison","c":"s","p":90,"a":90.9090909090909},"outrage":{"t":"dragon","c":"p","p":120,"a":85.45454545454545},"vice-grip":{"t":"normal","c":"p","p":55,"a":97.27272727272727},"splash":{"t":"normal","c":"x","p":0,"a":100},"muddy-water":{"t":"water","c":"s","p":90,"a":90.9090909090909},"crabhammer":{"t":"water","c":"p","p":100,"a":89.0909090909091},"aqua-jet":{"t":"water","c":"p","p":40,"a":100},"charge":{"t":"electric","c":"x","p":0,"a":100},"thunder-shock":{"t":"electric","c":"s","p":40,"a":100},"volt-switch":{"t":"electric","c":"s","p":70,"a":94.54545454545455},"electrify":{"t":"electric","c":"x","p":0,"a":100},"thunder-wave":{"t":"electric","c":"x","p":0,"a":90},"thunderbolt":{"t":"electric","c":"s","p":90,"a":90.9090909090909},"parabolic-charge":{"t":"electric","c":"s","p":65,"a":95.45454545454545},"dragon-tail":{"t":"dragon","c":"p","p":60,"a":96.36363636363636},"thunder":{"t":"electric","c":"s","p":110,"a":87.27272727272728},"dragon-claw":{"t":"dragon","c":"p","p":80,"a":92.72727272727272},"thrash":{"t":"normal","c":"p","p":120,"a":85.45454545454545},"stomp":{"t":"normal","c":"p","p":65,"a":95.45454545454545},"roar":{"t":"normal","c":"x","p":0,"a":100},"horn-drill":{"t":"normal","c":"p","p":0,"a":30},"head-smash":{"t":"rock","c":"p","p":150,"a":80},"powder-snow":{"t":"ice","c":"s","p":40,"a":100},"rock-slide":{"t":"rock","c":"p","p":75,"a":93.63636363636364},"icy-wind":{"t":"ice","c":"s","p":55,"a":97.27272727272727},"aurora-beam":{"t":"ice","c":"s","p":65,"a":95.45454545454545},"freeze-dry":{"t":"ice","c":"s","p":70,"a":94.54545454545455},"encore":{"t":"normal","c":"x","p":0,"a":100},"mist":{"t":"ice","c":"x","p":0,"a":100},"hail":{"t":"ice","c":"x","p":0,"a":100},"nature-power":{"t":"normal","c":"x","p":0,"a":100},"ice-beam":{"t":"ice","c":"s","p":90,"a":90.9090909090909},"swift":{"t":"normal","c":"s","p":60,"a":96.36363636363636},"last-resort":{"t":"normal","c":"p","p":140,"a":81.81818181818181},"blizzard":{"t":"ice","c":"s","p":110,"a":87.27272727272728},"wing-attack":{"t":"flying","c":"p","p":60,"a":96.36363636363636},"hyper-beam":{"t":"normal","c":"s","p":90,"a":90.9090909090909},"detect":{"t":"fighting","c":"x","p":0,"a":100},"flying-press":{"t":"fighting","c":"p","p":100,"a":89.0909090909091},"brick-break":{"t":"fighting","c":"p","p":75,"a":93.63636363636364},"nuzzle":{"t":"electric","c":"p","p":20,"a":100},"feather-dance":{"t":"flying","c":"x","p":0,"a":100},"sky-attack":{"t":"flying","c":"p","p":140,"a":81.81818181818181},"high-jump-kick":{"t":"fighting","c":"p","p":130,"a":83.63636363636364},"harden":{"t":"normal","c":"x","p":0,"a":100},"discharge":{"t":"electric","c":"s","p":80,"a":92.72727272727272},"snore":{"t":"normal","c":"s","p":50,"a":98.18181818181819},"power-gem":{"t":"rock","c":"s","p":80,"a":92.72727272727272},"rest":{"t":"psychic","c":"x","p":0,"a":100},"guard-split":{"t":"psychic","c":"x","p":0,"a":100},"stealth-rock":{"t":"rock","c":"x","p":0,"a":100},"absorb":{"t":"grass","c":"s","p":20,"a":100},"curse":{"t":"ghost","c":"x","p":0,"a":100},"dragon-breath":{"t":"dragon","c":"s","p":60,"a":96.36363636363636},"rain-dance":{"t":"water","c":"x","p":0,"a":100},"acid-spray":{"t":"poison","c":"s","p":40,"a":100},"astonish":{"t":"ghost","c":"p","p":30,"a":100},"power-whip":{"t":"grass","c":"p","p":120,"a":85.45454545454545},"torment":{"t":"dark","c":"x","p":0,"a":100},"recycle":{"t":"normal","c":"x","p":0,"a":100},"fairy-lock":{"t":"fairy","c":"x","p":0,"a":100},"flash-cannon":{"t":"steel","c":"s","p":80,"a":92.72727272727272},"confuse-ray":{"t":"ghost","c":"x","p":0,"a":100},"hex":{"t":"ghost","c":"s","p":65,"a":95.45454545454545},"branch-poke":{"t":"grass","c":"p","p":40,"a":100},"forests-curse":{"t":"grass","c":"x","p":0,"a":100},"trick-or-treat":{"t":"ghost","c":"x","p":0,"a":100},"shadow-claw":{"t":"ghost","c":"p","p":70,"a":94.54545454545455},"scary-face":{"t":"normal","c":"x","p":0,"a":100},"destiny-bond":{"t":"ghost","c":"x","p":0,"a":100},"ingrain":{"t":"grass","c":"x","p":0,"a":100},"bullet-seed":{"t":"grass","c":"p","p":77.49999999999999,"a":93.18181818181819},"phantom-force":{"t":"ghost","c":"p","p":90,"a":90.9090909090909},"avalanche":{"t":"ice","c":"p","p":60,"a":96.36363636363636},"ice-fang":{"t":"ice","c":"p","p":65,"a":95.45454545454545},"trick":{"t":"psychic","c":"x","p":0,"a":100},"recover":{"t":"normal","c":"x","p":0,"a":100},"rapid-spin":{"t":"normal","c":"p","p":50,"a":98.18181818181819},"shadow-ball":{"t":"ghost","c":"s","p":80,"a":92.72727272727272},"icicle-crash":{"t":"ice","c":"p","p":85,"a":91.81818181818181},"air-cutter":{"t":"flying","c":"s","p":60,"a":96.36363636363636},"whirlwind":{"t":"normal","c":"x","p":0,"a":100},"screech":{"t":"normal","c":"x","p":0,"a":85},"air-slash":{"t":"flying","c":"s","p":75,"a":93.63636363636364},"boomburst":{"t":"normal","c":"s","p":140,"a":81.81818181818181},"heal-pulse":{"t":"psychic","c":"x","p":0,"a":100},"geomancy":{"t":"fairy","c":"s","p":130,"a":83.63636363636364},"megahorn":{"t":"bug","c":"p","p":120,"a":85.45454545454545},"close-combat":{"t":"fighting","c":"p","p":120,"a":85.45454545454545},"gravity":{"t":"psychic","c":"x","p":0,"a":100},"snarl":{"t":"dark","c":"s","p":55,"a":97.27272727272727},"disable":{"t":"normal","c":"x","p":0,"a":100},"dragon-rush":{"t":"dragon","c":"p","p":100,"a":89.0909090909091},"oblivion-wing":{"t":"flying","c":"s","p":150,"a":80},"dark-pulse":{"t":"dark","c":"s","p":80,"a":92.72727272727272},"focus-blast":{"t":"fighting","c":"s","p":120,"a":85.45454545454545},"thousand-arrows":{"t":"ground","c":"p","p":110,"a":87.27272727272728},"core-enforcer":{"t":"dragon","c":"s","p":130,"a":83.63636363636364},"bind":{"t":"normal","c":"p","p":15,"a":100},"haze":{"t":"ice","c":"x","p":0,"a":100},"glare":{"t":"normal","c":"x","p":0,"a":100},"lands-wrath":{"t":"ground","c":"p","p":110,"a":87.27272727272728},"coil":{"t":"poison","c":"x","p":0,"a":100},"thousand-waves":{"t":"ground","c":"p","p":110,"a":87.27272727272728},"sandstorm":{"t":"rock","c":"x","p":0,"a":100},"diamond-storm":{"t":"rock","c":"p","p":130,"a":83.63636363636364},"power-split":{"t":"psychic","c":"x","p":0,"a":100},"ally-switch":{"t":"psychic","c":"x","p":0,"a":100},"steam-eruption":{"t":"water","c":"s","p":110,"a":87.27272727272728},"trick-room":{"t":"psychic","c":"x","p":0,"a":100},"wonder-room":{"t":"psychic","c":"x","p":0,"a":100},"scald":{"t":"water","c":"s","p":80,"a":92.72727272727272},"hyperspace-hole":{"t":"psychic","c":"s","p":130,"a":83.63636363636364},"explosion":{"t":"normal","c":"p","p":250,"a":80},"weather-ball":{"t":"normal","c":"s","p":50,"a":98.18181818181819},"nasty-plot":{"t":"dark","c":"x","p":0,"a":100},"zen-headbutt":{"t":"psychic","c":"p","p":80,"a":92.72727272727272},"struggle":{"t":"normal","c":"p","p":50,"a":98.18181818181819},"flare-blitz":{"t":"fire","c":"p","p":120,"a":85.45454545454545},"focus-energy":{"t":"normal","c":"x","p":0,"a":100},"inferno":{"t":"fire","c":"s","p":100,"a":89.0909090909091},"stored-power":{"t":"psychic","c":"s","p":20,"a":100},"endure":{"t":"normal","c":"x","p":0,"a":100},"reversal":{"t":"fighting","c":"p","p":40,"a":100},"final-gambit":{"t":"fighting","c":"s","p":0,"a":100},"giga-drain":{"t":"grass","c":"s","p":75,"a":93.63636363636364},"slam":{"t":"normal","c":"p","p":80,"a":92.72727272727272},"mega-drain":{"t":"grass","c":"s","p":40,"a":100},"gastro-acid":{"t":"poison","c":"x","p":0,"a":100},"leaf-storm":{"t":"grass","c":"s","p":130,"a":83.63636363636364},"defense-curl":{"t":"normal","c":"x","p":0,"a":100},"smog":{"t":"poison","c":"s","p":30,"a":100},"heat-crash":{"t":"fire","c":"p","p":80,"a":92.72727272727272},"soak":{"t":"water","c":"x","p":0,"a":100},"assurance":{"t":"dark","c":"p","p":60,"a":96.36363636363636},"bide":{"t":"normal","c":"p","p":0,"a":100},"v-create":{"t":"fire","c":"p","p":180,"a":80},"searing-shot":{"t":"fire","c":"s","p":100,"a":89.0909090909091},"after-you":{"t":"normal","c":"x","p":0,"a":100},"hyper-fang":{"t":"normal","c":"p","p":80,"a":92.72727272727272},"baton-pass":{"t":"normal","c":"x","p":0,"a":100},"yawn":{"t":"normal","c":"x","p":0,"a":100},"grass-knot":{"t":"grass","c":"s","p":60,"a":96.36363636363636},"natural-gift":{"t":"normal","c":"p","p":0,"a":100},"flame-burst":{"t":"fire","c":"s","p":70,"a":94.54545454545455},"amnesia":{"t":"psychic","c":"x","p":0,"a":100},"water-sport":{"t":"water","c":"x","p":0,"a":100},"moonlight":{"t":"fairy","c":"x","p":0,"a":100},"magic-coat":{"t":"psychic","c":"x","p":0,"a":100},"future-sight":{"t":"psychic","c":"s","p":120,"a":85.45454545454545},"dream-eater":{"t":"psychic","c":"s","p":100,"a":89.0909090909091},"mean-look":{"t":"normal","c":"x","p":0,"a":100},"shock-wave":{"t":"electric","c":"s","p":60,"a":96.36363636363636},"spark":{"t":"electric","c":"p","p":65,"a":95.45454545454545},"wild-charge":{"t":"electric","c":"p","p":90,"a":90.9090909090909},"rock-blast":{"t":"rock","c":"p","p":77.49999999999999,"a":93.18181818181819},"simple-beam":{"t":"normal","c":"x","p":0,"a":100},"brine":{"t":"water","c":"s","p":65,"a":95.45454545454545},"crush-claw":{"t":"normal","c":"p","p":75,"a":93.63636363636364},"drill-run":{"t":"ground","c":"p","p":80,"a":92.72727272727272},"metal-claw":{"t":"steel","c":"p","p":50,"a":98.18181818181819},"fissure":{"t":"ground","c":"p","p":0,"a":30},"low-kick":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"rock-throw":{"t":"rock","c":"p","p":50,"a":98.18181818181819},"dynamic-punch":{"t":"fighting","c":"p","p":100,"a":89.0909090909091},"bubble-beam":{"t":"water","c":"s","p":65,"a":95.45454545454545},"aqua-ring":{"t":"water","c":"x","p":0,"a":100},"uproar":{"t":"normal","c":"s","p":90,"a":90.9090909090909},"life-dew":{"t":"water","c":"x","p":0,"a":100},"drain-punch":{"t":"fighting","c":"p","p":75,"a":93.63636363636364},"focus-punch":{"t":"fighting","c":"p","p":150,"a":80},"wide-guard":{"t":"rock","c":"x","p":0,"a":100},"revenge":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"storm-throw":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"seismic-toss":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"rock-smash":{"t":"fighting","c":"p","p":40,"a":100},"counter":{"t":"fighting","c":"p","p":0,"a":100},"fell-stinger":{"t":"bug","c":"p","p":50,"a":98.18181818181819},"poison-sting":{"t":"poison","c":"p","p":15,"a":100},"venoshock":{"t":"poison","c":"s","p":65,"a":95.45454545454545},"venom-drench":{"t":"poison","c":"x","p":0,"a":100},"poison-powder":{"t":"poison","c":"x","p":0,"a":75},"sleep-powder":{"t":"grass","c":"x","p":0,"a":75},"wave-crash":{"t":"water","c":"p","p":120,"a":85.45454545454545},"sand-tomb":{"t":"ground","c":"p","p":35,"a":100},"struggle-bug":{"t":"bug","c":"s","p":50,"a":98.18181818181819},"belly-drum":{"t":"normal","c":"x","p":0,"a":100},"fire-punch":{"t":"fire","c":"p","p":75,"a":93.63636363636364},"x-scissor":{"t":"bug","c":"p","p":80,"a":92.72727272727272},"acupressure":{"t":"normal","c":"x","p":0,"a":100},"rock-wrecker":{"t":"rock","c":"p","p":100,"a":89.0909090909091},"beat-up":{"t":"dark","c":"p","p":30,"a":100},"cosmic-power":{"t":"psychic","c":"x","p":0,"a":100},"facade":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"night-shade":{"t":"ghost","c":"s","p":60,"a":96.36363636363636},"crafty-shield":{"t":"fairy","c":"x","p":0,"a":100},"power-trip":{"t":"dark","c":"p","p":20,"a":100},"u-turn":{"t":"bug","c":"p","p":70,"a":94.54545454545455},"poison-gas":{"t":"poison","c":"x","p":0,"a":90},"stockpile":{"t":"normal","c":"x","p":0,"a":100},"toxic-spikes":{"t":"poison","c":"x","p":0,"a":100},"swallow":{"t":"normal","c":"x","p":0,"a":100},"sludge":{"t":"poison","c":"s","p":65,"a":95.45454545454545},"belch":{"t":"poison","c":"s","p":120,"a":85.45454545454545},"gunk-shot":{"t":"poison","c":"p","p":120,"a":85.45454545454545},"night-daze":{"t":"dark","c":"s","p":85,"a":91.81818181818181},"knock-off":{"t":"dark","c":"p","p":65,"a":95.45454545454545},"sing":{"t":"normal","c":"x","p":0,"a":55},"tail-slap":{"t":"normal","c":"p","p":77.49999999999999,"a":93.18181818181819},"flatter":{"t":"dark","c":"x","p":0,"a":100},"tickle":{"t":"normal","c":"x","p":0,"a":100},"defog":{"t":"flying","c":"x","p":0,"a":100},"grudge":{"t":"ghost","c":"x","p":0,"a":100},"acid-armor":{"t":"poison","c":"x","p":0,"a":100},"mirror-coat":{"t":"psychic","c":"s","p":0,"a":100},"metal-burst":{"t":"steel","c":"p","p":0,"a":100},"clear-smog":{"t":"poison","c":"s","p":50,"a":98.18181818181819},"false-swipe":{"t":"normal","c":"p","p":40,"a":100},"rage-powder":{"t":"bug","c":"x","p":0,"a":100},"spore":{"t":"grass","c":"x","p":0,"a":100},"water-spout":{"t":"water","c":"s","p":150,"a":80},"whirlpool":{"t":"water","c":"s","p":35,"a":100},"healing-wish":{"t":"psychic","c":"x","p":0,"a":100},"electro-ball":{"t":"electric","c":"s","p":60,"a":96.36363636363636},"electroweb":{"t":"electric","c":"s","p":55,"a":97.27272727272727},"self-destruct":{"t":"normal","c":"p","p":200,"a":80},"gyro-ball":{"t":"steel","c":"p","p":60,"a":96.36363636363636},"charge-beam":{"t":"electric","c":"s","p":50,"a":98.18181818181819},"gear-grind":{"t":"steel","c":"p","p":100,"a":89.0909090909091},"shift-gear":{"t":"steel","c":"x","p":0,"a":100},"lock-on":{"t":"normal","c":"x","p":0,"a":100},"zap-cannon":{"t":"electric","c":"s","p":120,"a":85.45454545454545},"teleport":{"t":"psychic","c":"x","p":0,"a":100},"minimize":{"t":"normal","c":"x","p":0,"a":100},"icicle-spear":{"t":"ice","c":"p","p":77.49999999999999,"a":93.18181818181819},"breaking-swipe":{"t":"dragon","c":"p","p":60,"a":96.36363636363636},"dragon-dance":{"t":"dragon","c":"x","p":0,"a":100},"sheer-cold":{"t":"ice","c":"s","p":0,"a":30},"guillotine":{"t":"normal","c":"p","p":0,"a":30},"electric-terrain":{"t":"electric","c":"x","p":0,"a":100},"memento":{"t":"dark","c":"x","p":0,"a":100},"snowscape":{"t":"ice","c":"x","p":0,"a":100},"guard-swap":{"t":"psychic","c":"x","p":0,"a":100},"ice-shard":{"t":"ice","c":"p","p":40,"a":100},"power-swap":{"t":"psychic","c":"x","p":0,"a":100},"shadow-punch":{"t":"ghost","c":"p","p":60,"a":96.36363636363636},"mega-punch":{"t":"normal","c":"p","p":80,"a":92.72727272727272},"fury-attack":{"t":"normal","c":"p","p":46.49999999999999,"a":98.81818181818181},"throat-chop":{"t":"dark","c":"p","p":80,"a":92.72727272727272},"horn-attack":{"t":"normal","c":"p","p":65,"a":95.45454545454545},"heavy-slam":{"t":"steel","c":"p","p":80,"a":92.72727272727272},"bone-rush":{"t":"ground","c":"p","p":77.49999999999999,"a":93.18181818181819},"fire-lash":{"t":"fire","c":"p","p":80,"a":92.72727272727272},"spit-up":{"t":"normal","c":"s","p":0,"a":100},"flame-wheel":{"t":"fire","c":"p","p":60,"a":96.36363636363636},"leech-life":{"t":"bug","c":"p","p":80,"a":92.72727272727272},"heat-wave":{"t":"fire","c":"s","p":95,"a":90},"wildbolt-storm":{"t":"electric","c":"s","p":100,"a":89.0909090909091},"blue-flare":{"t":"fire","c":"s","p":140,"a":81.81818181818181},"thunder-fang":{"t":"electric","c":"p","p":65,"a":95.45454545454545},"freeze-shock":{"t":"ice","c":"p","p":140,"a":81.81818181818181},"ice-burn":{"t":"ice","c":"s","p":140,"a":81.81818181818181},"fusion-bolt":{"t":"electric","c":"p","p":100,"a":89.0909090909091},"block":{"t":"normal","c":"x","p":0,"a":100},"frost-breath":{"t":"ice","c":"s","p":60,"a":96.36363636363636},"rock-tomb":{"t":"rock","c":"p","p":60,"a":96.36363636363636},"force-palm":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"stomping-tantrum":{"t":"ground","c":"p","p":75,"a":93.63636363636364},"secret-sword":{"t":"fighting","c":"s","p":130,"a":83.63636363636364},"glaciate":{"t":"ice","c":"s","p":65,"a":95.45454545454545},"teeter-dance":{"t":"normal","c":"x","p":0,"a":100},"head-charge":{"t":"normal","c":"p","p":120,"a":85.45454545454545},"magnet-rise":{"t":"electric","c":"x","p":0,"a":100},"fusion-flare":{"t":"fire","c":"s","p":100,"a":89.0909090909091},"bolt-strike":{"t":"electric","c":"p","p":130,"a":83.63636363636364},"earth-power":{"t":"ground","c":"s","p":90,"a":90.9090909090909},"sandsear-storm":{"t":"ground","c":"s","p":100,"a":89.0909090909091},"perish-song":{"t":"normal","c":"x","p":0,"a":100},"bleakwind-storm":{"t":"flying","c":"s","p":100,"a":89.0909090909091},"relic-song":{"t":"normal","c":"s","p":75,"a":93.63636363636364},"techno-blast":{"t":"normal","c":"s","p":120,"a":85.45454545454545},"headlong-rush":{"t":"ground","c":"p","p":120,"a":85.45454545454545},"mach-punch":{"t":"fighting","c":"p","p":40,"a":100},"slack-off":{"t":"normal","c":"x","p":0,"a":100},"raging-fury":{"t":"fire","c":"p","p":120,"a":85.45454545454545},"feint":{"t":"normal","c":"p","p":30,"a":100},"drill-peck":{"t":"flying","c":"p","p":80,"a":92.72727272727272},"infestation":{"t":"bug","c":"s","p":20,"a":100},"lunge":{"t":"bug","c":"p","p":80,"a":92.72727272727272},"defend-order":{"t":"bug","c":"x","p":0,"a":100},"aromatic-mist":{"t":"fairy","c":"x","p":0,"a":100},"attack-order":{"t":"bug","c":"p","p":90,"a":90.9090909090909},"leafage":{"t":"grass","c":"p","p":40,"a":100},"morning-sun":{"t":"normal","c":"x","p":0,"a":100},"liquidation":{"t":"water","c":"p","p":85,"a":91.81818181818181},"double-hit":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"comeuppance":{"t":"dark","c":"p","p":1,"a":100},"tearful-look":{"t":"normal","c":"x","p":0,"a":100},"mimic":{"t":"normal","c":"x","p":0,"a":100},"copycat":{"t":"normal","c":"x","p":0,"a":100},"dazzling-gleam":{"t":"fairy","c":"s","p":80,"a":92.72727272727272},"chatter":{"t":"flying","c":"s","p":65,"a":95.45454545454545},"spite":{"t":"ghost","c":"x","p":0,"a":100},"confide":{"t":"normal","c":"x","p":0,"a":100},"metronome":{"t":"normal","c":"x","p":0,"a":100},"vacuum-wave":{"t":"fighting","c":"s","p":40,"a":100},"extreme-speed":{"t":"normal","c":"p","p":80,"a":92.72727272727272},"meteor-mash":{"t":"steel","c":"p","p":90,"a":90.9090909090909},"poison-fang":{"t":"poison","c":"p","p":50,"a":98.18181818181819},"cross-poison":{"t":"poison","c":"p","p":70,"a":94.54545454545455},"poison-jab":{"t":"poison","c":"p","p":80,"a":92.72727272727272},"leaf-tornado":{"t":"grass","c":"s","p":65,"a":95.45454545454545},"ice-punch":{"t":"ice","c":"p","p":75,"a":93.63636363636364},"thunder-punch":{"t":"electric","c":"p","p":75,"a":93.63636363636364},"lava-plume":{"t":"fire","c":"s","p":80,"a":92.72727272727272},"conversion":{"t":"normal","c":"x","p":0,"a":100},"conversion-2":{"t":"normal","c":"x","p":0,"a":100},"tri-attack":{"t":"normal","c":"s","p":80,"a":92.72727272727272},"aurora-veil":{"t":"ice","c":"x","p":0,"a":100},"mystical-power":{"t":"psychic","c":"s","p":70,"a":94.54545454545455},"iron-tail":{"t":"steel","c":"p","p":100,"a":89.0909090909091},"spacial-rend":{"t":"dragon","c":"s","p":140,"a":81.81818181818181},"roar-of-time":{"t":"dragon","c":"s","p":140,"a":81.81818181818181},"magma-storm":{"t":"fire","c":"s","p":140,"a":81.81818181818181},"body-press":{"t":"fighting","c":"p","p":80,"a":92.72727272727272},"crush-grip":{"t":"normal","c":"p","p":120,"a":85.45454545454545},"lunar-blessing":{"t":"psychic","c":"x","p":0,"a":100},"lunar-dance":{"t":"psychic","c":"x","p":0,"a":100},"shadow-force":{"t":"ghost","c":"p","p":120,"a":85.45454545454545},"dive":{"t":"water","c":"p","p":80,"a":92.72727272727272},"take-heart":{"t":"psychic","c":"x","p":0,"a":100},"tail-glow":{"t":"bug","c":"x","p":0,"a":100},"dark-void":{"t":"dark","c":"x","p":0,"a":60},"seed-flare":{"t":"grass","c":"s","p":120,"a":85.45454545454545},"judgment":{"t":"normal","c":"s","p":100,"a":89.0909090909091},"heart-swap":{"t":"psychic","c":"x","p":0,"a":100},"twister":{"t":"dragon","c":"s","p":40,"a":100},"follow-me":{"t":"normal","c":"x","p":0,"a":100},"pay-day":{"t":"normal","c":"p","p":40,"a":100},"rage-fist":{"t":"ghost","c":"p","p":50,"a":98.18181818181819},"strength":{"t":"normal","c":"p","p":80,"a":92.72727272727272},"dual-chop":{"t":"dragon","c":"p","p":80,"a":92.72727272727272},"surf":{"t":"water","c":"s","p":90,"a":90.9090909090909},"sludge-wave":{"t":"poison","c":"s","p":95,"a":90},"smart-strike":{"t":"steel","c":"p","p":70,"a":94.54545454545455},"cut":{"t":"normal","c":"p","p":50,"a":98.18181818181819},"eerie-impulse":{"t":"electric","c":"x","p":0,"a":100},"bonemerang":{"t":"ground","c":"p","p":100,"a":89.0909090909091},"axe-kick":{"t":"fighting","c":"p","p":120,"a":85.45454545454545},"blaze-kick":{"t":"fire","c":"p","p":85,"a":91.81818181818181},"mega-kick":{"t":"normal","c":"p","p":120,"a":85.45454545454545},"bullet-punch":{"t":"steel","c":"p","p":40,"a":100},"soft-boiled":{"t":"normal","c":"x","p":0,"a":100},"waterfall":{"t":"water","c":"p","p":80,"a":92.72727272727272},"lovely-kiss":{"t":"normal","c":"x","p":0,"a":75},"submission":{"t":"fighting","c":"p","p":80,"a":92.72727272727272},"raging-bull":{"t":"normal","c":"p","p":90,"a":90.9090909090909},"transform":{"t":"normal","c":"x","p":0,"a":100},"high-horsepower":{"t":"ground","c":"p","p":95,"a":90},"sleep-talk":{"t":"normal","c":"x","p":0,"a":100},"magnetic-flux":{"t":"electric","c":"x","p":0,"a":100},"reflect-type":{"t":"normal","c":"x","p":0,"a":100},"psystrike":{"t":"psychic","c":"s","p":130,"a":83.63636363636364},"eruption":{"t":"fire","c":"s","p":150,"a":80},"toxic-thread":{"t":"poison","c":"x","p":0,"a":100},"psycho-shift":{"t":"psychic","c":"x","p":0,"a":100},"twin-beam":{"t":"psychic","c":"s","p":80,"a":92.72727272727272},"quash":{"t":"dark","c":"x","p":0,"a":100},"hyper-drill":{"t":"normal","c":"p","p":100,"a":89.0909090909091},"hidden-power":{"t":"normal","c":"s","p":60,"a":96.36363636363636},"octazooka":{"t":"water","c":"s","p":65,"a":95.45454545454545},"present":{"t":"normal","c":"p","p":40,"a":100},"sketch":{"t":"normal","c":"x","p":0,"a":100},"triple-kick":{"t":"fighting","c":"p","p":60,"a":96.36363636363636},"heal-bell":{"t":"normal","c":"x","p":0,"a":100},"aeroblast":{"t":"flying","c":"s","p":150,"a":80},"mind-reader":{"t":"normal","c":"x","p":0,"a":100},"sacred-fire":{"t":"fire","c":"p","p":160,"a":80},"mist-ball":{"t":"psychic","c":"s","p":130,"a":83.63636363636364},"luster-purge":{"t":"psychic","c":"s","p":130,"a":83.63636363636364},"origin-pulse":{"t":"water","c":"s","p":160,"a":80},"thief":{"t":"dark","c":"p","p":60,"a":96.36363636363636},"precipice-blades":{"t":"ground","c":"p","p":120,"a":85.45454545454545},"dragon-ascent":{"t":"flying","c":"p","p":120,"a":85.45454545454545},"psycho-boost":{"t":"psychic","c":"s","p":140,"a":81.81818181818181},"doom-desire":{"t":"steel","c":"s","p":140,"a":81.81818181818181},"alluring-voice":{"t":"fairy","c":"s","p":80,"a":92.72727272727272},"assist":{"t":"normal","c":"x","p":0,"a":100},"barrage":{"t":"normal","c":"p","p":46.49999999999999,"a":98.81818181818181},"barrier":{"t":"psychic","c":"x","p":0,"a":100},"bestow":{"t":"normal","c":"x","p":0,"a":100},"bone-club":{"t":"ground","c":"p","p":65,"a":95.45454545454545},"bubble":{"t":"water","c":"s","p":40,"a":100},"burning-jealousy":{"t":"fire","c":"s","p":70,"a":94.54545454545455},"camouflage":{"t":"normal","c":"x","p":0,"a":100},"captivate":{"t":"normal","c":"x","p":0,"a":100},"chilling-water":{"t":"water","c":"s","p":50,"a":98.18181818181819},"chip-away":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"clamp":{"t":"water","c":"p","p":35,"a":100},"comet-punch":{"t":"normal","c":"p","p":55.8,"a":97.12727272727273},"constrict":{"t":"normal","c":"p","p":10,"a":100},"dizzy-punch":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"double-slap":{"t":"normal","c":"p","p":46.49999999999999,"a":98.81818181818181},"draco-meteor":{"t":"dragon","c":"s","p":130,"a":83.63636363636364},"dragon-rage":{"t":"dragon","c":"s","p":60,"a":96.36363636363636},"dual-wingbeat":{"t":"flying","c":"p","p":80,"a":92.72727272727272},"egg-bomb":{"t":"normal","c":"p","p":100,"a":89.0909090909091},"embargo":{"t":"dark","c":"x","p":0,"a":100},"expanding-force":{"t":"psychic","c":"s","p":80,"a":92.72727272727272},"feint-attack":{"t":"dark","c":"p","p":60,"a":96.36363636363636},"fire-pledge":{"t":"fire","c":"s","p":80,"a":92.72727272727272},"flash":{"t":"normal","c":"x","p":0,"a":100},"flip-turn":{"t":"water","c":"p","p":60,"a":96.36363636363636},"foresight":{"t":"normal","c":"x","p":0,"a":100},"frustration":{"t":"normal","c":"p","p":0,"a":100},"grass-pledge":{"t":"grass","c":"s","p":80,"a":92.72727272727272},"grass-whistle":{"t":"grass","c":"x","p":0,"a":55},"grassy-glide":{"t":"grass","c":"p","p":55,"a":97.27272727272727},"heal-block":{"t":"psychic","c":"x","p":0,"a":100},"heal-order":{"t":"bug","c":"x","p":0,"a":100},"heart-stamp":{"t":"psychic","c":"p","p":60,"a":96.36363636363636},"ice-spinner":{"t":"ice","c":"p","p":80,"a":92.72727272727272},"ion-deluge":{"t":"electric","c":"x","p":0,"a":100},"jump-kick":{"t":"fighting","c":"p","p":100,"a":89.0909090909091},"kinesis":{"t":"psychic","c":"x","p":0,"a":80},"lash-out":{"t":"dark","c":"p","p":75,"a":93.63636363636364},"lucky-chant":{"t":"normal","c":"x","p":0,"a":100},"magnet-bomb":{"t":"steel","c":"p","p":60,"a":96.36363636363636},"magnitude":{"t":"ground","c":"p","p":70,"a":94.54545454545455},"mat-block":{"t":"fighting","c":"x","p":0,"a":100},"me-first":{"t":"normal","c":"x","p":0,"a":100},"meditate":{"t":"psychic","c":"x","p":0,"a":100},"meteor-beam":{"t":"rock","c":"s","p":120,"a":85.45454545454545},"miracle-eye":{"t":"psychic","c":"x","p":0,"a":100},"mirror-move":{"t":"flying","c":"x","p":0,"a":100},"mirror-shot":{"t":"steel","c":"s","p":65,"a":95.45454545454545},"mud-bomb":{"t":"ground","c":"s","p":65,"a":95.45454545454545},"mud-sport":{"t":"ground","c":"x","p":0,"a":100},"needle-arm":{"t":"grass","c":"p","p":60,"a":96.36363636363636},"nightmare":{"t":"ghost","c":"x","p":0,"a":100},"ominous-wind":{"t":"ghost","c":"s","p":60,"a":96.36363636363636},"poltergeist":{"t":"ghost","c":"p","p":110,"a":87.27272727272728},"pounce":{"t":"bug","c":"p","p":50,"a":98.18181818181819},"power-up-punch":{"t":"fighting","c":"p","p":40,"a":100},"psychic-fangs":{"t":"psychic","c":"p","p":85,"a":91.81818181818181},"psychic-noise":{"t":"psychic","c":"s","p":75,"a":93.63636363636364},"psywave":{"t":"psychic","c":"s","p":50,"a":98.18181818181819},"punishment":{"t":"dark","c":"p","p":0,"a":100},"pursuit":{"t":"dark","c":"p","p":40,"a":100},"rage":{"t":"normal","c":"p","p":20,"a":100},"razor-wind":{"t":"normal","c":"s","p":80,"a":92.72727272727272},"refresh":{"t":"normal","c":"x","p":0,"a":100},"return":{"t":"normal","c":"p","p":0,"a":100},"rock-climb":{"t":"normal","c":"p","p":90,"a":90.9090909090909},"scale-shot":{"t":"dragon","c":"p","p":77.49999999999999,"a":93.18181818181819},"scorching-sands":{"t":"ground","c":"s","p":70,"a":94.54545454545455},"secret-power":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"sharpen":{"t":"normal","c":"x","p":0,"a":100},"signal-beam":{"t":"bug","c":"s","p":75,"a":93.63636363636364},"silver-wind":{"t":"bug","c":"s","p":60,"a":96.36363636363636},"skitter-smack":{"t":"bug","c":"p","p":70,"a":94.54545454545455},"skull-bash":{"t":"normal","c":"p","p":130,"a":83.63636363636364},"sky-drop":{"t":"flying","c":"p","p":60,"a":96.36363636363636},"sky-uppercut":{"t":"fighting","c":"p","p":85,"a":91.81818181818181},"smelling-salts":{"t":"normal","c":"p","p":70,"a":94.54545454545455},"snatch":{"t":"dark","c":"x","p":0,"a":100},"solar-blade":{"t":"grass","c":"p","p":125,"a":84.54545454545455},"sonic-boom":{"t":"normal","c":"s","p":40,"a":100},"spider-web":{"t":"bug","c":"x","p":0,"a":100},"spike-cannon":{"t":"normal","c":"p","p":61.99999999999999,"a":96},"steamroller":{"t":"bug","c":"p","p":65,"a":95.45454545454545},"supercell-slam":{"t":"electric","c":"p","p":100,"a":89.0909090909091},"synchronoise":{"t":"psychic","c":"s","p":120,"a":85.45454545454545},"telekinesis":{"t":"psychic","c":"x","p":0,"a":100},"temper-flare":{"t":"fire","c":"p","p":75,"a":93.63636363636364},"tera-blast":{"t":"normal","c":"s","p":80,"a":92.72727272727272},"trailblaze":{"t":"grass","c":"p","p":50,"a":98.18181818181819},"triple-axel":{"t":"ice","c":"p","p":120,"a":85.45454545454545},"trump-card":{"t":"normal","c":"s","p":0,"a":100},"twineedle":{"t":"bug","c":"p","p":50,"a":98.18181818181819},"wake-up-slap":{"t":"fighting","c":"p","p":70,"a":94.54545454545455},"wring-out":{"t":"normal","c":"s","p":0,"a":100},"darkest-lariat":{"t":"dark","c":"p","p":85,"a":91.81818181818181},"karate-chop":{"t":"fighting","c":"p","p":50,"a":98.18181818181819},"powder":{"t":"bug","c":"x","p":0,"a":100},"judgment-fire":{"t":"fire","c":"s","p":100,"a":89.0909090909091},"judgment-water":{"t":"water","c":"s","p":100,"a":89.0909090909091},"judgment-grass":{"t":"grass","c":"s","p":100,"a":89.0909090909091},"judgment-electric":{"t":"electric","c":"s","p":100,"a":89.0909090909091},"judgment-ice":{"t":"ice","c":"s","p":100,"a":89.0909090909091},"judgment-fighting":{"t":"fighting","c":"s","p":100,"a":89.0909090909091},"judgment-poison":{"t":"poison","c":"s","p":100,"a":89.0909090909091},"judgment-ground":{"t":"ground","c":"s","p":100,"a":89.0909090909091},"judgment-flying":{"t":"flying","c":"s","p":100,"a":89.0909090909091},"judgment-psychic":{"t":"psychic","c":"s","p":100,"a":89.0909090909091},"judgment-bug":{"t":"bug","c":"s","p":100,"a":89.0909090909091},"judgment-rock":{"t":"rock","c":"s","p":100,"a":89.0909090909091},"judgment-ghost":{"t":"ghost","c":"s","p":100,"a":89.0909090909091},"judgment-dragon":{"t":"dragon","c":"s","p":100,"a":89.0909090909091},"judgment-dark":{"t":"dark","c":"s","p":100,"a":89.0909090909091},"judgment-steel":{"t":"steel","c":"s","p":100,"a":89.0909090909091},"judgment-fairy":{"t":"fairy","c":"s","p":100,"a":89.0909090909091},"techno-blast-water":{"t":"water","c":"s","p":120,"a":85.45454545454545},"techno-blast-electric":{"t":"electric","c":"s","p":120,"a":85.45454545454545},"techno-blast-fire":{"t":"fire","c":"s","p":120,"a":85.45454545454545},"techno-blast-ice":{"t":"ice","c":"s","p":120,"a":85.45454545454545},"become-god":{"t":"normal","c":"p","p":999,"a":80},"hyperspace-fury":{"t":"dark","c":"p","p":105,"a":88.18181818181819}},"zones":{"144":{"zid":144,"counter":null,"burst":null,"weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":11.336,"power":0.272},"1":{"hp":6.2694,"power":0.952},"2":{"hp":5.1462,"power":1.243},"3":{"hp":4.7601,"power":1.499},"4":{"hp":4.3551,"power":1.738},"5":{"hp":3.9204,"power":2.024}}},"145":{"zid":145,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"knobs":{"0":{"hp":6.156,"power":0.352},"1":{"hp":4.6413,"power":0.867},"2":{"hp":4.1121,"power":1.051},"3":{"hp":3.6558,"power":1.263},"4":{"hp":2.9322,"power":1.61},"5":{"hp":2.6946,"power":1.832}}},"146":{"zid":146,"counter":null,"burst":null,"weather":"ash","when":null,"mega":false,"knobs":{"0":{"hp":10.343,"power":0.293},"1":{"hp":6.9255,"power":0.654},"2":{"hp":6.2181,"power":0.789},"3":{"hp":5.1003,"power":1.09},"4":{"hp":5.0571,"power":1.114},"5":{"hp":4.2633,"power":1.346}}},"150":{"zid":150,"counter":null,"burst":"psystrike","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.607,"power":0.349},"1":{"hp":2.8647,"power":1.206},"2":{"hp":2.6487,"power":1.416},"3":{"hp":2.4894,"power":1.566},"4":{"hp":2.1897,"power":1.844},"5":{"hp":1.9386,"power":2.141}}},"151":{"zid":151,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.593,"power":0.509},"1":{"hp":3.0213,"power":1.643},"2":{"hp":2.5218,"power":2.187},"3":{"hp":2.3895,"power":2.619},"4":{"hp":2.1465,"power":3.253},"5":{"hp":1.9332,"power":3.727}}},"243":{"zid":243,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":4.3443,"power":1.767},"2":{"hp":4.1742,"power":1.902},"3":{"hp":3.7881,"power":2.313},"4":{"hp":3.5397,"power":2.566},"5":{"hp":3.0807,"power":3.039}}},"244":{"zid":244,"counter":null,"burst":null,"weather":"sun","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":3.9717,"power":1.234},"2":{"hp":3.5721,"power":1.525},"3":{"hp":3.1131,"power":1.919},"4":{"hp":2.8188,"power":2.252},"5":{"hp":2.6217,"power":2.525}}},"245":{"zid":245,"counter":null,"burst":null,"weather":"rain","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":2.7081,"power":1.334},"2":{"hp":2.3544,"power":1.722},"3":{"hp":2.0979,"power":2.133},"4":{"hp":1.5849,"power":3.025},"5":{"hp":1.6578,"power":2.92}}},"249":{"zid":249,"counter":null,"burst":"aeroblast","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.569,"power":0.463},"1":{"hp":2.511,"power":1.315},"2":{"hp":2.2383,"power":1.561},"3":{"hp":2.1816,"power":1.762},"4":{"hp":1.7658,"power":2.223},"5":{"hp":1.5633,"power":2.601}}},"250":{"zid":250,"counter":null,"burst":"sacred-fire","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":13.467,"power":0.305},"1":{"hp":8.1108,"power":0.898},"2":{"hp":6.6987,"power":1.205},"3":{"hp":6.1263,"power":1.536},"4":{"hp":5.481,"power":1.742},"5":{"hp":4.8708,"power":2.035}}},"251":{"zid":251,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":6.576,"power":0.533},"1":{"hp":4.2687,"power":1.33},"2":{"hp":3.8151,"power":1.559},"3":{"hp":3.4884,"power":1.888},"4":{"hp":3.1185,"power":2.263},"5":{"hp":2.781,"power":2.628}}},"377":{"zid":377,"counter":null,"burst":"rock-slide","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":6.637,"power":0.6},"1":{"hp":3.5883,"power":1.419},"2":{"hp":3.0753,"power":1.888},"3":{"hp":2.8107,"power":2.315},"4":{"hp":2.6001,"power":2.585},"5":{"hp":2.3247,"power":2.902}}},"378":{"zid":378,"counter":null,"burst":"blizzard","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":8.008,"power":0.517},"1":{"hp":4.6818,"power":1.075},"2":{"hp":3.8124,"power":1.776},"3":{"hp":3.4506,"power":2.138},"4":{"hp":3.0996,"power":2.392},"5":{"hp":2.8242,"power":2.651}}},"379":{"zid":379,"counter":null,"burst":"iron-head","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.915,"power":0.771},"1":{"hp":3.0348,"power":2.251},"2":{"hp":2.862,"power":2.563},"3":{"hp":2.6001,"power":3.038},"4":{"hp":2.2518,"power":3.639},"5":{"hp":2.1141,"power":3.919}}},"380":{"zid":380,"counter":null,"burst":null,"weather":"breeze","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":3.8232,"power":1.078},"2":{"hp":3.5073,"power":1.276},"3":{"hp":2.7405,"power":1.808},"4":{"hp":2.5029,"power":2.063},"5":{"hp":2.2653,"power":2.407}}},"381":{"zid":381,"counter":null,"burst":null,"weather":"breeze","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":3.3885,"power":1.217},"2":{"hp":3.0618,"power":1.422},"3":{"hp":2.7702,"power":1.77},"4":{"hp":2.5029,"power":2.068},"5":{"hp":2.2626,"power":2.385}}},"382":{"zid":382,"counter":null,"burst":"origin-pulse","weather":"storm","when":null,"mega":false,"knobs":{"0":{"hp":5.289,"power":0.397},"1":{"hp":3.4938,"power":0.799},"2":{"hp":3.2373,"power":0.914},"3":{"hp":2.9268,"power":1.117},"4":{"hp":2.754,"power":1.254},"5":{"hp":2.4435,"power":1.441}}},"383":{"zid":383,"counter":null,"burst":"precipice-blades","weather":"sun","when":null,"mega":false,"knobs":{"0":{"hp":6.703,"power":0.4},"1":{"hp":4.3227,"power":0.744},"2":{"hp":4.0338,"power":0.861},"3":{"hp":3.5775,"power":1.079},"4":{"hp":3.2103,"power":1.215},"5":{"hp":2.781,"power":1.464}}},"384":{"zid":384,"counter":null,"burst":"dragon-ascent","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":8.828,"power":0.277},"1":{"hp":5.3001,"power":0.749},"2":{"hp":4.9167,"power":0.881},"3":{"hp":4.401,"power":1.087},"4":{"hp":4.158,"power":1.174},"5":{"hp":3.456,"power":1.474}}},"385":{"zid":385,"counter":null,"burst":"doom-desire","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":5.999,"power":0.54},"1":{"hp":3.9771,"power":1.386},"2":{"hp":3.5181,"power":1.733},"3":{"hp":3.0672,"power":2.261},"4":{"hp":2.8296,"power":2.554},"5":{"hp":2.3517,"power":3.116}}},"386":{"zid":386,"counter":null,"burst":"psycho-boost","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":14.206,"power":0.556},"1":{"hp":8.6643,"power":1.151},"2":{"hp":7.7922,"power":1.442},"3":{"hp":6.9498,"power":1.867},"4":{"hp":6.2019,"power":2.319},"5":{"hp":5.589,"power":2.786}}},"480":{"zid":480,"counter":null,"burst":"mystical-power","weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":4.325,"power":1.04},"1":{"hp":2.7999,"power":3.14},"2":{"hp":2.5002,"power":3.863},"3":{"hp":2.1654,"power":5.11},"4":{"hp":2.025,"power":5.83},"5":{"hp":1.8171,"power":6.658}}},"481":{"zid":481,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":5,"power":2.2},"1":{"hp":3.1158,"power":2.935},"2":{"hp":2.7945,"power":3.523},"3":{"hp":2.5029,"power":4.212},"4":{"hp":2.2788,"power":4.753},"5":{"hp":2.0115,"power":5.579}}},"482":{"zid":482,"counter":null,"burst":"mystical-power","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":9.154,"power":0.512},"1":{"hp":4.4118,"power":2.013},"2":{"hp":4.239,"power":2.346},"3":{"hp":3.8259,"power":2.919},"4":{"hp":3.4938,"power":3.489},"5":{"hp":3.1239,"power":4.019}}},"483":{"zid":483,"counter":null,"burst":"roar-of-time","weather":null,"when":"day","mega":false,"knobs":{"0":{"hp":4.989,"power":0.244},"1":{"hp":3.2157,"power":0.515},"2":{"hp":2.6163,"power":0.686},"3":{"hp":2.5191,"power":0.835},"4":{"hp":2.2788,"power":0.933},"5":{"hp":2.0682,"power":1.054}}},"484":{"zid":484,"counter":null,"burst":"spacial-rend","weather":null,"when":"night","mega":false,"knobs":{"0":{"hp":4.439,"power":0.218},"1":{"hp":2.8539,"power":0.665},"2":{"hp":2.3787,"power":0.829},"3":{"hp":2.1141,"power":1.014},"4":{"hp":1.944,"power":1.135},"5":{"hp":1.728,"power":1.314}}},"485":{"zid":485,"counter":null,"burst":"magma-storm","weather":"ash","when":null,"mega":false,"knobs":{"0":{"hp":8.452,"power":0.405},"1":{"hp":4.7925,"power":1.206},"2":{"hp":4.6278,"power":1.39},"3":{"hp":4.1229,"power":1.733},"4":{"hp":3.9555,"power":1.821},"5":{"hp":3.4128,"power":2.217}}},"486":{"zid":486,"counter":null,"burst":"giga-impact","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":6.579,"power":0.271},"1":{"hp":3.0024,"power":0.617},"2":{"hp":2.6973,"power":0.773},"3":{"hp":2.4327,"power":0.984},"4":{"hp":2.2653,"power":1.166},"5":{"hp":2.0709,"power":1.397}}},"487":{"zid":487,"counter":null,"burst":"shadow-force","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.08,"power":0.374},"1":{"hp":2.4489,"power":0.712},"2":{"hp":2.1141,"power":0.898},"3":{"hp":2.0331,"power":1.074},"4":{"hp":1.6956,"power":1.313},"5":{"hp":1.593,"power":1.432}}},"488":{"zid":488,"counter":null,"burst":"moonblast","weather":null,"when":null,"moon":"full","mega":false,"knobs":{"0":{"hp":3.261,"power":0.908},"1":{"hp":2.2491,"power":2.352},"2":{"hp":2.0169,"power":2.843},"3":{"hp":1.6497,"power":3.714},"4":{"hp":1.4796,"power":4.156},"5":{"hp":1.3041,"power":4.841}}},"491":{"zid":491,"counter":null,"burst":"dark-pulse","weather":null,"when":null,"moon":"new","mega":false,"knobs":{"0":{"hp":7.865,"power":0.848},"1":{"hp":5.0571,"power":1.845},"2":{"hp":4.4523,"power":2.226},"3":{"hp":3.9825,"power":2.705},"4":{"hp":3.3021,"power":3.359},"5":{"hp":3.0132,"power":3.693}}},"492":{"zid":492,"counter":null,"burst":"seed-flare","weather":null,"when":"night","mega":false,"knobs":{"0":{"hp":5.921,"power":1.583},"1":{"hp":4.0149,"power":3.198},"2":{"hp":3.5559,"power":3.967},"3":{"hp":3.213,"power":4.818},"4":{"hp":2.8242,"power":5.721},"5":{"hp":2.7432,"power":6.167}}},"493":{"zid":493,"counter":null,"burst":"judgment","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.4992,"power":0.617615},"2":{"hp":3.08367,"power":0.755814},"3":{"hp":2.73375,"power":0.938041},"4":{"hp":2.42757,"power":1.079909},"5":{"hp":2.187,"power":1.223}}},"494":{"zid":494,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":5.981,"power":0.53},"1":{"hp":3.3588,"power":1.008},"2":{"hp":2.9754,"power":1.275},"3":{"hp":2.6541,"power":1.686},"4":{"hp":2.6001,"power":1.645},"5":{"hp":2.2842,"power":1.917}}},"638":{"zid":638,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":10.071,"power":0.366},"1":{"hp":5.6322,"power":1.104},"2":{"hp":5.3568,"power":1.462},"3":{"hp":4.9491,"power":1.756},"4":{"hp":4.0041,"power":2.207},"5":{"hp":3.8259,"power":2.414}}},"639":{"zid":639,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":8.814,"power":0.409},"1":{"hp":4.6872,"power":1.006},"2":{"hp":4.158,"power":1.187},"3":{"hp":3.6963,"power":1.496},"4":{"hp":3.3048,"power":1.691},"5":{"hp":2.8728,"power":2.016}}},"640":{"zid":640,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":14.803,"power":0.698},"1":{"hp":8.7345,"power":1.632},"2":{"hp":7.7382,"power":1.952},"3":{"hp":7.0713,"power":2.349},"4":{"hp":6.2721,"power":2.786},"5":{"hp":5.5431,"power":3.286}}},"641":{"zid":641,"counter":null,"burst":null,"weather":"gale","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":5.5188,"power":0.977},"2":{"hp":4.9437,"power":1.17},"3":{"hp":4.8735,"power":1.31},"4":{"hp":4.0527,"power":1.615},"5":{"hp":3.834,"power":1.754}}},"642":{"zid":642,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"knobs":{"0":{"hp":10,"power":0.6},"1":{"hp":5.1138,"power":0.918},"2":{"hp":4.8654,"power":1.103},"3":{"hp":4.3821,"power":1.347},"4":{"hp":3.8448,"power":1.579},"5":{"hp":3.51,"power":1.804}}},"643":{"zid":643,"counter":null,"burst":null,"weather":null,"when":"day","mega":false,"knobs":{"0":{"hp":6.188,"power":0.229},"1":{"hp":3.1428,"power":0.68},"2":{"hp":2.7972,"power":0.818},"3":{"hp":2.5272,"power":0.999},"4":{"hp":2.2599,"power":1.087},"5":{"hp":1.9602,"power":1.325}}},"644":{"zid":644,"counter":null,"burst":null,"weather":null,"when":"night","mega":false,"knobs":{"0":{"hp":4.543,"power":0.369},"1":{"hp":2.889,"power":0.734},"2":{"hp":2.5704,"power":0.9},"3":{"hp":2.376,"power":1.097},"4":{"hp":2.0088,"power":1.406},"5":{"hp":1.7766,"power":1.703}}},"645":{"zid":645,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":16.905,"power":0.205},"1":{"hp":8.9397,"power":0.613},"2":{"hp":7.9866,"power":0.734},"3":{"hp":6.9633,"power":0.892},"4":{"hp":6.6555,"power":0.962},"5":{"hp":5.6619,"power":1.165}}},"646":{"zid":646,"counter":null,"burst":null,"weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":5.181,"power":0.432},"1":{"hp":2.5191,"power":1.13},"2":{"hp":2.3355,"power":1.243},"3":{"hp":2.106,"power":1.519},"4":{"hp":1.7928,"power":1.889},"5":{"hp":1.6092,"power":2.157}}},"647":{"zid":647,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":7.125,"power":0.643},"1":{"hp":3.9096,"power":1.494},"2":{"hp":3.5208,"power":1.84},"3":{"hp":3.1725,"power":2.087},"4":{"hp":2.9295,"power":2.372},"5":{"hp":2.4651,"power":2.923}}},"648":{"zid":648,"counter":null,"burst":null,"weather":null,"when":"day","mega":false,"knobs":{"0":{"hp":6.22,"power":0.4},"1":{"hp":3.051,"power":1.268},"2":{"hp":2.8728,"power":1.44},"3":{"hp":2.5434,"power":1.759},"4":{"hp":2.3058,"power":1.97},"5":{"hp":2.0817,"power":2.309}}},"649":{"zid":649,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":17.382,"power":0.436},"1":{"hp":11.3373,"power":0.925},"2":{"hp":8.8695,"power":1.281},"3":{"hp":9.3177,"power":1.344},"4":{"hp":7.2657,"power":1.756},"5":{"hp":7.3467,"power":1.779}}},"716":{"zid":716,"counter":null,"burst":"geomancy","weather":null,"when":"day","mega":false,"knobs":{"0":{"hp":4.867,"power":0.577},"1":{"hp":3.024,"power":1.021},"2":{"hp":2.6757,"power":1.28},"3":{"hp":2.3328,"power":1.595},"4":{"hp":2.1222,"power":1.747},"5":{"hp":2.0007,"power":1.924}}},"717":{"zid":717,"counter":null,"burst":"oblivion-wing","weather":null,"when":"night","mega":false,"knobs":{"0":{"hp":5.542,"power":0.443},"1":{"hp":3.2562,"power":0.795},"2":{"hp":2.9268,"power":0.965},"3":{"hp":2.5569,"power":1.262},"4":{"hp":2.3139,"power":1.41},"5":{"hp":2.1627,"power":1.533}}},"718":{"zid":718,"counter":null,"burst":"thousand-arrows","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":10.159,"power":0.531},"1":{"hp":6.2208,"power":0.858},"2":{"hp":5.4513,"power":1.321},"3":{"hp":5.2137,"power":1.45},"4":{"hp":4.1742,"power":1.9},"5":{"hp":4.0689,"power":2.007}}},"719":{"zid":719,"counter":null,"burst":"diamond-storm","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":9.138,"power":0.853},"1":{"hp":5.6079,"power":1.372},"2":{"hp":4.995,"power":1.639},"3":{"hp":4.536,"power":2.018},"4":{"hp":4.2633,"power":2.25},"5":{"hp":3.7341,"power":2.631}}},"720":{"zid":720,"counter":null,"burst":"hyperspace-hole","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":17.439,"power":0.619},"1":{"hp":10.8567,"power":1.149},"2":{"hp":9.0909,"power":1.457},"3":{"hp":8.181,"power":1.776},"4":{"hp":7.3764,"power":2.032},"5":{"hp":6.4773,"power":2.376}}},"721":{"zid":721,"counter":null,"burst":"steam-eruption","weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":5.476,"power":0.509},"1":{"hp":2.9862,"power":1.252},"2":{"hp":2.6811,"power":1.531},"3":{"hp":2.2761,"power":1.957},"4":{"hp":2.2113,"power":2.105},"5":{"hp":2.0169,"power":2.319}}},"38601":{"zid":386,"counter":null,"burst":"psycho-boost","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":14.206,"power":0.556},"1":{"hp":21.0681,"power":0.829},"2":{"hp":18.0387,"power":1.031},"3":{"hp":16.9479,"power":1.228},"4":{"hp":15.5034,"power":1.448},"5":{"hp":12.4713,"power":1.957}}},"38602":{"zid":386,"counter":null,"burst":"psycho-boost","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":14.206,"power":0.556},"1":{"hp":2.9646,"power":2.506},"2":{"hp":2.6379,"power":2.935},"3":{"hp":2.3868,"power":3.65},"4":{"hp":2.1627,"power":4.189},"5":{"hp":1.9143,"power":4.851}}},"38603":{"zid":386,"counter":null,"burst":"psycho-boost","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":14.206,"power":0.556},"1":{"hp":5.1543,"power":1.938},"2":{"hp":4.6035,"power":2.333},"3":{"hp":4.1283,"power":2.813},"4":{"hp":3.699,"power":3.094},"5":{"hp":3.2886,"power":3.636}}},"48701":{"zid":48701,"counter":null,"burst":"shadow-force","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":4.633,"power":0.319},"1":{"hp":2.8512,"power":0.584},"2":{"hp":2.4867,"power":0.74},"3":{"hp":2.3841,"power":0.88},"4":{"hp":1.9953,"power":1.13},"5":{"hp":1.7928,"power":1.279}}},"49201":{"zid":49201,"counter":null,"burst":"seed-flare","weather":null,"when":"day","mega":false,"knobs":{"0":{"hp":10.261,"power":0.738},"1":{"hp":5.9211,"power":1.689},"2":{"hp":5.2812,"power":2.087},"3":{"hp":5.0301,"power":2.356},"4":{"hp":4.1958,"power":3.049},"5":{"hp":3.6828,"power":3.608}}},"49301":{"zid":493,"counter":null,"burst":"judgment-fire","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.65904,"power":0.82719},"2":{"hp":3.224529,"power":1.012284},"3":{"hp":2.858625,"power":1.256346},"4":{"hp":2.538459,"power":1.446354},"5":{"hp":2.2869,"power":1.638}}},"49302":{"zid":493,"counter":null,"burst":"judgment-water","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.4128,"power":0.899405},"2":{"hp":3.00753,"power":1.100658},"3":{"hp":2.66625,"power":1.366027},"4":{"hp":2.36763,"power":1.572623},"5":{"hp":2.133,"power":1.781}}},"49303":{"zid":493,"counter":null,"burst":"judgment-grass","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":4.41072,"power":1.112515},"2":{"hp":3.886947,"power":1.361454},"3":{"hp":3.445875,"power":1.689701},"4":{"hp":3.059937,"power":1.945249},"5":{"hp":2.7567,"power":2.203}}},"49304":{"zid":493,"counter":null,"burst":"judgment-electric","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.23136,"power":0.691345},"2":{"hp":2.847636,"power":0.846042},"3":{"hp":2.5245,"power":1.050023},"4":{"hp":2.241756,"power":1.208827},"5":{"hp":2.0196,"power":1.369}}},"49305":{"zid":493,"counter":null,"burst":"judgment-ice","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":4.58784,"power":0.609535},"2":{"hp":4.043034,"power":0.745926},"3":{"hp":3.58425,"power":0.925769},"4":{"hp":3.182814,"power":1.065781},"5":{"hp":2.8674,"power":1.207}}},"49306":{"zid":493,"counter":null,"burst":"judgment-fighting","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.48192,"power":1.244825},"2":{"hp":3.068442,"power":1.52337},"3":{"hp":2.72025,"power":1.890655},"4":{"hp":2.415582,"power":2.176595},"5":{"hp":2.1762,"power":2.465}}},"49307":{"zid":493,"counter":null,"burst":"judgment-poison","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.38688,"power":0.66054},"2":{"hp":2.984688,"power":0.808344},"3":{"hp":2.646,"power":1.003236},"4":{"hp":2.349648,"power":1.154964},"5":{"hp":2.1168,"power":1.308}}},"49308":{"zid":493,"counter":null,"burst":"judgment-ground","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.564,"power":0.88476},"2":{"hp":3.140775,"power":1.082736},"3":{"hp":2.784375,"power":1.343784},"4":{"hp":2.472525,"power":1.547016},"5":{"hp":2.2275,"power":1.752}}},"49309":{"zid":493,"counter":null,"burst":"judgment-flying","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.33072,"power":0.5656},"2":{"hp":2.935197,"power":0.69216},"3":{"hp":2.602125,"power":0.85904},"4":{"hp":2.310687,"power":0.98896},"5":{"hp":2.0817,"power":1.12}}},"49310":{"zid":493,"counter":null,"burst":"judgment-psychic","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.49056,"power":0.604485},"2":{"hp":3.076056,"power":0.739746},"3":{"hp":2.727,"power":0.918099},"4":{"hp":2.421576,"power":1.056951},"5":{"hp":2.1816,"power":1.197}}},"49311":{"zid":493,"counter":null,"burst":"judgment-bug","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":4.0392,"power":0.97667},"2":{"hp":3.559545,"power":1.195212},"3":{"hp":3.155625,"power":1.483378},"4":{"hp":2.802195,"power":1.707722},"5":{"hp":2.5245,"power":1.934}}},"49312":{"zid":493,"counter":null,"burst":"judgment-rock","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.84048,"power":0.66761},"2":{"hp":3.384423,"power":0.816996},"3":{"hp":3.000375,"power":1.013974},"4":{"hp":2.664333,"power":1.167326},"5":{"hp":2.4003,"power":1.322}}},"49313":{"zid":493,"counter":null,"burst":"judgment-ghost","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.07152,"power":0.63125},"2":{"hp":2.706777,"power":0.7725},"3":{"hp":2.399625,"power":0.95875},"4":{"hp":2.130867,"power":1.10375},"5":{"hp":1.9197,"power":1.25}}},"49314":{"zid":493,"counter":null,"burst":"judgment-dragon","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":2.8728,"power":0.77164},"2":{"hp":2.531655,"power":0.944304},"3":{"hp":2.244375,"power":1.171976},"4":{"hp":1.993005,"power":1.349224},"5":{"hp":1.7955,"power":1.528}}},"49315":{"zid":493,"counter":null,"burst":"judgment-dark","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":3.4776,"power":0.77164},"2":{"hp":3.064635,"power":0.944304},"3":{"hp":2.716875,"power":1.171976},"4":{"hp":2.412585,"power":1.349224},"5":{"hp":2.1735,"power":1.528}}},"49316":{"zid":493,"counter":null,"burst":"judgment-steel","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":4.30704,"power":0.90597},"2":{"hp":3.795579,"power":1.108692},"3":{"hp":3.364875,"power":1.375998},"4":{"hp":2.988009,"power":1.584102},"5":{"hp":2.6919,"power":1.794}}},"49317":{"zid":493,"counter":null,"burst":"judgment-fairy","weather":null,"when":null,"mega":false,"wb":true,"knobs":{"0":{"hp":3.9,"power":0.48},"1":{"hp":2.97216,"power":0.853955},"2":{"hp":2.619216,"power":1.045038},"3":{"hp":2.322,"power":1.296997},"4":{"hp":2.061936,"power":1.493153},"5":{"hp":1.8576,"power":1.691}}},"64101":{"zid":64101,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":8.255,"power":0.543},"1":{"hp":5.1516,"power":1.009},"2":{"hp":4.5522,"power":1.23},"3":{"hp":4.2282,"power":1.45},"4":{"hp":3.699,"power":1.692},"5":{"hp":3.2238,"power":1.979}}},"64201":{"zid":64201,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":9.704,"power":0.339},"1":{"hp":5.8374,"power":0.66},"2":{"hp":4.9032,"power":0.827},"3":{"hp":4.3443,"power":1.004},"4":{"hp":3.8718,"power":1.191},"5":{"hp":3.4101,"power":1.433}}},"64501":{"zid":64501,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":16.535,"power":0.175},"1":{"hp":10.8081,"power":0.4},"2":{"hp":8.8236,"power":0.527},"3":{"hp":7.884,"power":0.638},"4":{"hp":7.182,"power":0.729},"5":{"hp":6.372,"power":0.893}}},"64601":{"zid":64601,"counter":null,"burst":null,"weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":4.915,"power":0.357},"1":{"hp":2.4975,"power":0.966},"2":{"hp":2.1978,"power":1.178},"3":{"hp":2.052,"power":1.387},"4":{"hp":1.7739,"power":1.694},"5":{"hp":1.6173,"power":1.878}}},"64602":{"zid":64602,"counter":null,"burst":null,"weather":"snow","when":null,"mega":false,"knobs":{"0":{"hp":6.979,"power":0.19},"1":{"hp":3.9879,"power":0.374},"2":{"hp":2.943,"power":0.556},"3":{"hp":2.5731,"power":0.723},"4":{"hp":2.3247,"power":0.875},"5":{"hp":2.3598,"power":0.868}}},"64801":{"zid":64801,"counter":null,"burst":null,"weather":null,"when":"night","mega":false,"knobs":{"0":{"hp":6.625,"power":0.705},"1":{"hp":4.1418,"power":1.378},"2":{"hp":3.7071,"power":1.648},"3":{"hp":3.3102,"power":2.063},"4":{"hp":2.9052,"power":2.491},"5":{"hp":2.6271,"power":2.889}}},"64901":{"zid":64901,"counter":null,"burst":null,"weather":null,"when":null,"chromaOf":649,"mega":false,"knobs":{"0":{"hp":17.388,"power":0.247},"1":{"hp":11.3373,"power":0.925},"2":{"hp":8.8695,"power":1.281},"3":{"hp":9.3177,"power":1.344},"4":{"hp":7.2657,"power":1.756},"5":{"hp":7.3467,"power":1.779}}},"64902":{"zid":64902,"counter":null,"burst":null,"weather":null,"when":null,"chromaOf":649,"mega":false,"knobs":{"0":{"hp":20.978,"power":0.369},"1":{"hp":11.3373,"power":0.925},"2":{"hp":8.8695,"power":1.281},"3":{"hp":9.3177,"power":1.344},"4":{"hp":7.2657,"power":1.756},"5":{"hp":7.3467,"power":1.779}}},"64903":{"zid":64903,"counter":null,"burst":null,"weather":null,"when":null,"chromaOf":649,"mega":false,"knobs":{"0":{"hp":20.95,"power":0.361},"1":{"hp":11.3373,"power":0.925},"2":{"hp":8.8695,"power":1.281},"3":{"hp":9.3177,"power":1.344},"4":{"hp":7.2657,"power":1.756},"5":{"hp":7.3467,"power":1.779}}},"64904":{"zid":64904,"counter":null,"burst":null,"weather":null,"when":null,"chromaOf":649,"mega":false,"knobs":{"0":{"hp":21.541,"power":0.374},"1":{"hp":11.3373,"power":0.925},"2":{"hp":8.8695,"power":1.281},"3":{"hp":9.3177,"power":1.344},"4":{"hp":7.2657,"power":1.756},"5":{"hp":7.3467,"power":1.779}}},"70181":{"zid":9070181,"counter":null,"burst":null,"weather":"gale","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":5.9,"power":0.731}}},"70801":{"zid":9070801,"counter":null,"burst":null,"weather":"rain","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":5.53,"power":0.761}}},"71301":{"zid":9071301,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":4.41,"power":0.421}}},"71501":{"zid":71501,"counter":null,"burst":"psystrike","weather":"psyche","weatherDamage":{"psychic":1.1,"flying":0.75,"fairy":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":3,"power":0.925},"1":{"hp":2.7297,"power":0.864},"2":{"hp":2.4489,"power":1.041},"3":{"hp":2.2113,"power":1.269},"4":{"hp":1.9656,"power":1.464},"5":{"hp":1.7307,"power":1.704}}},"71502":{"zid":71502,"counter":null,"burst":"psystrike","weather":"psyche","weatherDamage":{"psychic":1.1,"bug":0.75,"ghost":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":3.6,"power":0.87},"1":{"hp":5.2947,"power":0.553},"2":{"hp":4.7142,"power":0.663},"3":{"hp":4.1904,"power":0.791},"4":{"hp":3.726,"power":0.886},"5":{"hp":3.3345,"power":0.999}}},"72001":{"zid":72001,"counter":null,"burst":"hyperspace-hole","weather":null,"when":null,"mega":false,"knobs":{"0":{"hp":12.911,"power":0.264},"1":{"hp":6.9687,"power":0.74},"2":{"hp":6.561,"power":0.85},"3":{"hp":5.9724,"power":1.032},"4":{"hp":5.3433,"power":1.182},"5":{"hp":4.9653,"power":1.317}}},"73101":{"zid":9073101,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":6.72,"power":2.215}}},"73191":{"zid":9073191,"counter":null,"burst":null,"weather":"rain","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":11.9,"power":0.448}}},"73341":{"zid":9073341,"counter":null,"burst":null,"weather":"gale","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":4.62,"power":0.878}}},"73591":{"zid":9073591,"counter":null,"burst":null,"weather":"storm","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":7.09,"power":0.901}}},"73621":{"zid":9073621,"counter":null,"burst":null,"weather":"snow","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":6.56,"power":0.992}}},"73801":{"zid":73801,"counter":null,"burst":"mist-ball","weather":"breeze","weatherDamage":{"ice":0.75,"bug":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":3.9,"power":0.89},"1":{"hp":2.9322,"power":0.728},"2":{"hp":2.5893,"power":0.91},"3":{"hp":2.3274,"power":1.101},"4":{"hp":2.0358,"power":1.279},"5":{"hp":1.8117,"power":1.498}}},"73811":{"zid":73811,"counter":null,"burst":"luster-purge","weather":"breeze","weatherDamage":{"ice":0.75,"bug":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":4.2,"power":0.875},"1":{"hp":4.1094,"power":0.533},"2":{"hp":3.6612,"power":0.657},"3":{"hp":3.2994,"power":0.869},"4":{"hp":2.9187,"power":1.025},"5":{"hp":2.6298,"power":1.188}}},"73821":{"zid":73821,"counter":null,"burst":"origin-pulse","weather":"storm","weatherDamage":{"water":1.1,"fire":0.9,"grass":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":3.9,"power":0.64},"1":{"hp":3.9123,"power":0.486},"2":{"hp":3.5208,"power":0.572},"3":{"hp":3.1104,"power":0.706},"4":{"hp":2.7702,"power":0.811},"5":{"hp":2.4678,"power":0.924}}},"73831":{"zid":73831,"counter":null,"burst":"precipice-blades","weather":"sun","weatherDamage":{"fire":1.1,"water":0.5},"when":null,"mega":true,"knobs":{"0":{"hp":3.6,"power":0.55},"1":{"hp":4.2201,"power":0.393},"2":{"hp":3.726,"power":0.474},"3":{"hp":3.3291,"power":0.584},"4":{"hp":2.9403,"power":0.675},"5":{"hp":2.6082,"power":0.779}}},"73841":{"zid":73841,"counter":null,"burst":"dragon-ascent","weather":"gale","weatherDamage":{"flying":1.1,"ice":0.5,"rock":0.75},"when":null,"mega":true,"knobs":{"0":{"hp":3.6,"power":0.615},"1":{"hp":3.4965,"power":0.554},"2":{"hp":3.1401,"power":0.648},"3":{"hp":2.835,"power":0.778},"4":{"hp":2.5299,"power":0.916},"5":{"hp":2.268,"power":1.072}}},"74481":{"zid":9074481,"counter":null,"burst":null,"weather":null,"when":null,"mega":false,"mch":true,"shiny":true,"knobs":{"0":{"hp":8.12,"power":0.447}}},"74601":{"zid":9074601,"counter":null,"burst":null,"weather":"blizzard","when":null,"mega":false,"mch":true,"knobs":{"0":{"hp":9.29,"power":0.802}}},"77191":{"zid":77191,"counter":null,"burst":"diamond-storm","weather":"sand","weatherDamage":{"steel":0.5},"when":null,"mega":true,"knobs":{"0":{"hp":4.5,"power":1.225},"1":{"hp":5.3109,"power":0.777},"2":{"hp":4.7547,"power":0.934},"3":{"hp":4.2714,"power":1.1},"4":{"hp":3.8124,"power":1.264},"5":{"hp":3.4344,"power":1.427}}}},"underground":{"themes":{"flooded":{"types":["water","grass","electric"],"wild":[3,9,26,45,47,55,62,71,73,80,87,91,99,101,103,119,121,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230,254,260,272,275,279,286,310,311,312,319,321,332,340,342,346,350,357,365,367,368,369,370,389,395,400,405,407,413,417,419,421,423,455,457,460,462,465,466,470,479,497,503,512,516,523,537,542,547,549,550,556,565,581,586,587,591,593,594,596,598,604,618,652,658,673,689,693,695,702,709,711],"wildByCap":{"151":[3,9,26,45,47,55,62,71,73,80,82,87,91,99,101,103,114,117,119,121,125,130,131,134,135,139,141],"251":[3,9,26,45,47,55,62,71,73,80,82,87,91,99,101,103,114,119,121,125,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230],"386":[3,9,26,45,47,55,62,71,73,80,82,87,91,99,101,103,114,119,121,125,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230,254,260,272,275,279,286,310,311,312,315,319,321,332,340,342,346,350,357,365,367,368,369,370],"493":[3,9,26,45,47,55,62,71,73,80,87,91,99,101,103,119,121,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230,254,260,272,275,279,286,310,311,312,319,321,332,340,342,346,350,357,365,367,368,369,370,389,395,400,405,407,413,417,419,421,423,455,457,460,462,465,466,470,479],"649":[3,9,26,45,47,55,62,71,73,80,87,91,99,101,103,119,121,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230,254,260,272,275,279,286,310,311,312,319,321,332,340,342,346,350,357,365,367,368,369,370,389,395,400,405,407,413,417,419,421,423,455,457,460,462,465,466,470,479,497,503,512,516,523,537,542,547,549,550,556,565,581,586,587,591,593,594,596,598,604,618],"721":[3,9,26,45,47,55,62,71,73,80,87,91,99,101,103,119,121,130,131,134,135,139,141,154,160,171,181,182,184,186,189,192,195,199,211,222,224,226,230,254,260,272,275,279,286,310,311,312,319,321,332,340,342,346,350,357,365,367,368,369,370,389,395,400,405,407,413,417,419,421,423,455,457,460,462,465,466,470,479,497,503,512,516,523,537,542,547,549,550,556,565,581,586,587,591,593,594,596,598,604,618,652,658,673,689,693,695,702,709,711]},"guard":[466,462,465,395,389,470,405,407,419,460]},"volcanic":{"types":["fire","rock","ground"],"wild":[6,28,31,34,38,51,59,76,78,105,136,139,141,142,157,185,195,208,213,219,222,229,232,248,257,260,306,323,324,330,337,338,340,344,346,348,369,389,392,409,411,423,445,450,464,467,472,473,476,500,514,526,530,537,553,555,558,565,567,609,618,623,631,637,655,660,663,668,689,697,699,703],"wildByCap":{"151":[6,28,31,34,38,51,59,76,78,95,105,112,126,136,139,141,142],"251":[6,28,31,34,38,51,59,76,78,105,112,126,136,139,141,142,157,185,195,207,208,213,219,221,222,229,232,248],"386":[6,28,31,34,38,51,59,76,78,105,112,126,136,139,141,142,157,185,195,207,208,213,219,221,222,229,232,248,257,260,299,306,323,324,330,337,338,340,344,346,348,369],"493":[6,28,31,34,38,51,59,76,78,105,136,139,141,142,157,185,195,208,213,219,222,229,232,248,257,260,306,323,324,330,337,338,340,344,346,348,369,389,392,409,411,423,445,450,464,467,472,473,476],"649":[6,28,31,34,38,51,59,76,78,105,136,139,141,142,157,185,195,208,213,219,222,229,232,248,257,260,306,323,324,330,337,338,340,344,346,348,369,389,392,409,411,423,445,450,464,467,472,473,476,500,514,526,530,537,553,555,558,565,567,609,618,623,631,637],"721":[6,28,31,34,38,51,59,76,78,105,136,139,141,142,157,185,195,208,213,219,222,229,232,248,257,260,306,323,324,330,337,338,340,344,346,348,369,389,392,409,411,423,445,450,464,467,472,473,476,500,514,526,530,537,553,555,558,565,567,609,618,623,631,637,655,660,663,668,689,697,699,703]},"guard":[445,467,464,392,473,389,450,476,472,409]},"crystal":{"types":["ice","psychic","steel"],"wild":[65,80,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,225,227,282,303,306,308,326,337,338,344,358,362,365,376,395,411,437,448,460,461,462,471,473,475,476,478,518,528,530,561,576,579,584,589,598,601,606,614,615,625,632,655,678,681,687,699,707,713],"wildByCap":{"151":[65,80,82,87,91,97,103,121,122,124,131],"251":[65,80,82,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,215,221,225,227],"386":[65,80,82,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,215,221,225,227,282,303,306,308,326,337,338,344,358,362,365,376],"493":[65,80,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,225,227,282,303,306,308,326,337,338,344,358,362,365,376,395,411,437,448,460,461,462,471,473,475,476,478],"649":[65,80,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,225,227,282,303,306,308,326,337,338,344,358,362,365,376,395,411,437,448,460,461,462,471,473,475,476,478,518,528,530,561,576,579,584,589,598,601,606,614,615,625,632],"721":[65,80,87,91,97,103,121,122,124,131,178,196,199,201,202,203,205,208,212,225,227,282,303,306,308,326,337,338,344,358,362,365,376,395,411,437,448,460,461,462,471,473,475,476,478,518,528,530,561,576,579,584,589,598,601,606,614,615,625,632,655,678,681,687,699,707,713]},"guard":[462,395,473,448,471,476,475,461,437,411]},"dark":{"types":["ghost","dark","poison"],"wild":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635,658,675,681,687,691,709,711],"wildByCap":{"151":[3,15,24,31,34,42,45,49,71,73,89,94,110],"251":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,198,200,211,215,229,248],"386":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,198,200,211,215,229,248,262,269,275,292,302,315,317,319,332,336,342,354,356,359],"493":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479],"649":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635],"721":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635,658,675,681,687,691,709,711]},"guard":[477,407,461,430,452,426,429,454,442,478]},"ancient":{"types":["dragon","fighting","fairy"],"wild":[36,40,57,62,68,106,107,122,149,184,210,214,230,237,257,282,286,297,303,308,330,334,373,392,445,448,454,468,475,500,534,538,539,547,560,612,620,621,635,652,671,675,683,685,691,697,700,701,702,703,706,707,715],"wildByCap":{"151":[36,40,57,62,68,106,107,122,149],"251":[36,40,57,62,68,106,107,122,149,176,184,210,214,230,237],"386":[36,40,57,62,68,106,107,122,149,176,184,210,214,230,237,257,282,286,297,303,308,330,334,373],"493":[36,40,57,62,68,106,107,122,149,184,210,214,230,237,257,282,286,297,303,308,330,334,373,392,445,448,454,468,475],"649":[36,40,57,62,68,106,107,122,149,184,210,214,230,237,257,282,286,297,303,308,330,334,373,392,445,448,454,468,475,500,534,538,539,547,560,612,620,621,635],"721":[36,40,57,62,68,106,107,122,149,184,210,214,230,237,257,282,286,297,303,308,330,334,373,392,445,448,454,468,475,500,534,538,539,547,560,612,620,621,635,652,671,675,683,685,691,697,700,701,702,703,706,707,715]},"guard":[445,468,392,448,475,454]},"galleries":{"types":["normal","bug","flying"],"wild":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,137,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637,660,663,666,668,676,695,701,715],"wildByCap":{"151":[6,12,15,18,20,22,40,42,47,49,53,83,85,108,113,115,123,127,128,130,132,137,142,143,149],"251":[6,12,15,18,20,22,40,47,49,53,83,85,108,115,127,128,130,132,137,142,143,149,162,164,166,168,169,176,178,189,190,193,198,203,205,206,207,212,213,214,217,225,226,227,233,234,235,241,242],"386":[6,12,15,18,20,22,40,47,49,53,83,85,108,115,127,128,130,132,137,142,143,149,162,164,166,168,169,176,178,189,190,193,198,203,205,206,207,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373],"493":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,137,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474],"649":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,137,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637],"721":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,137,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637,660,663,666,668,676,695,701,715]},"guard":[468,474,463,469,472,430,426,398,424,428]},"shadowy":{"types":["ghost","dark","poison"],"wild":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635,658,675,681,687,691,709,711],"wildByCap":{"151":[3,15,24,31,34,42,45,49,71,73,89,94,110],"251":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,198,200,211,215,229,248],"386":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,198,200,211,215,229,248,262,269,275,292,302,315,317,319,332,336,342,354,356,359],"493":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479],"649":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635],"721":[3,15,24,31,34,45,49,71,73,89,94,110,168,169,197,211,229,248,262,269,275,292,302,317,319,332,336,342,354,359,407,426,429,430,435,442,452,454,461,477,478,479,510,545,553,560,563,569,571,591,593,609,623,625,630,635,658,675,681,687,691,709,711]},"guard":[477,407,461,430,452,426,429,454,442,478]},"tunnels":{"types":["normal","bug","flying"],"wild":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,137,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637,660,663,666,668,676,695,701,715],"wildByCap":{"151":[6,12,15,18,20,22,40,42,47,49,53,83,85,108,113,115,123,127,128,130,132,137,142,143,149],"251":[6,12,15,18,20,22,40,47,49,53,83,85,108,115,127,128,130,132,142,143,149,162,164,166,168,169,176,178,189,190,193,198,203,205,206,207,212,213,214,217,225,226,227,233,234,235,241,242],"386":[6,12,15,18,20,22,40,47,49,53,83,85,108,115,127,128,130,132,142,143,149,162,164,166,168,169,176,178,189,190,193,198,203,205,206,207,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373],"493":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474],"649":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637],"721":[6,12,15,18,20,22,40,47,49,53,83,85,115,127,128,130,132,142,143,149,162,164,166,168,169,178,189,203,205,206,212,213,214,217,225,226,227,233,234,235,241,242,264,267,269,277,279,284,289,291,292,295,301,313,314,327,334,335,348,351,352,357,373,398,400,402,413,414,416,424,426,428,430,432,441,463,468,469,472,474,505,508,521,528,531,542,545,558,561,567,573,581,586,587,589,596,617,626,628,630,632,637,660,663,666,668,676,695,701,715]},"guard":[468,474,463,469,472,430,426,398,424,428]},"lush":{"types":["grass","bug","fairy"],"wild":[3,12,15,36,40,45,47,49,71,103,122,127,154,166,168,182,184,189,192,205,210,212,213,214,254,267,269,272,275,282,284,286,291,292,303,313,314,332,346,348,357,389,402,407,413,414,416,421,455,460,465,468,469,470,497,512,542,545,547,549,556,558,586,589,591,596,598,617,632,637,652,666,671,673,683,685,700,702,703,707,709,711],"wildByCap":{"151":[3,12,15,36,40,45,47,49,71,103,114,122,123,127],"251":[3,12,15,36,40,45,47,49,71,103,114,122,127,154,166,168,176,182,184,189,192,193,205,210,212,213,214],"386":[3,12,15,36,40,45,47,49,71,103,114,122,127,154,166,168,176,182,184,189,192,193,205,210,212,213,214,254,267,269,272,275,282,284,286,291,292,303,313,314,315,332,346,348,357],"493":[3,12,15,36,40,45,47,49,71,103,122,127,154,166,168,182,184,189,192,205,210,212,213,214,254,267,269,272,275,282,284,286,291,292,303,313,314,332,346,348,357,389,402,407,413,414,416,421,455,460,465,468,469,470],"649":[3,12,15,36,40,45,47,49,71,103,122,127,154,166,168,182,184,189,192,205,210,212,213,214,254,267,269,272,275,282,284,286,291,292,303,313,314,332,346,348,357,389,402,407,413,414,416,421,455,460,465,468,469,470,497,512,542,545,547,549,556,558,586,589,591,596,598,617,632,637],"721":[3,12,15,36,40,45,47,49,71,103,122,127,154,166,168,182,184,189,192,205,210,212,213,214,254,267,269,272,275,282,284,286,291,292,303,313,314,332,346,348,357,389,402,407,413,414,416,421,455,460,465,468,469,470,497,512,542,545,547,549,556,558,586,589,591,596,598,617,632,637,652,666,671,673,683,685,700,702,703,707,709,711]},"guard":[468,465,389,470,407,469,460,416,455,421]},"industrial":{"types":["electric","steel","poison"],"wild":[3,15,24,26,31,34,45,49,71,73,89,94,101,110,135,168,169,171,181,205,208,211,212,227,269,303,306,310,311,312,317,336,376,395,405,407,411,417,435,437,448,452,454,462,466,476,479,523,530,545,569,587,589,591,596,598,601,604,618,625,632,681,691,695,702,707],"wildByCap":{"151":[3,15,24,26,31,34,42,45,49,71,73,82,89,94,101,110,125,135],"251":[3,15,24,26,31,34,45,49,71,73,82,89,94,101,110,125,135,168,169,171,181,205,208,211,212,227],"386":[3,15,24,26,31,34,45,49,71,73,82,89,94,101,110,125,135,168,169,171,181,205,208,211,212,227,269,303,306,310,311,312,315,317,336,376],"493":[3,15,24,26,31,34,45,49,71,73,89,94,101,110,135,168,169,171,181,205,208,211,212,227,269,303,306,310,311,312,317,336,376,395,405,407,411,417,435,437,448,452,454,462,466,476,479],"649":[3,15,24,26,31,34,45,49,71,73,89,94,101,110,135,168,169,171,181,205,208,211,212,227,269,303,306,310,311,312,317,336,376,395,405,407,411,417,435,437,448,452,454,462,466,476,479,523,530,545,569,587,589,591,596,598,601,604,618,625,632],"721":[3,15,24,26,31,34,45,49,71,73,89,94,101,110,135,168,169,171,181,205,208,211,212,227,269,303,306,310,311,312,317,336,376,395,405,407,411,417,435,437,448,452,454,462,466,476,479,523,530,545,569,587,589,591,596,598,601,604,618,625,632,681,691,695,702,707]},"guard":[466,462,395,448,476,405,407,437,452,411]},"frozen":{"types":["ice","water","flying"],"wild":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,178,184,186,189,195,199,211,222,224,225,226,227,230,260,267,272,277,279,284,291,319,321,334,340,342,350,357,362,365,367,368,369,370,373,395,398,400,414,416,419,423,426,430,441,457,460,461,468,469,471,472,473,478,503,516,521,528,537,550,561,565,567,581,584,587,593,594,614,615,628,630,658,663,666,689,693,699,701,713,715],"wildByCap":{"151":[6,9,12,18,22,42,55,62,73,80,83,85,87,91,99,117,119,121,123,124,130,131,134,139,141,142,149],"251":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,176,178,184,186,189,193,195,198,199,207,211,215,221,222,224,225,226,227,230],"386":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,176,178,184,186,189,193,195,198,199,207,211,215,221,222,224,225,226,227,230,260,267,272,277,279,284,291,319,321,334,340,342,350,357,362,365,367,368,369,370,373],"493":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,178,184,186,189,195,199,211,222,224,225,226,227,230,260,267,272,277,279,284,291,319,321,334,340,342,350,357,362,365,367,368,369,370,373,395,398,400,414,416,419,423,426,430,441,457,460,461,468,469,471,472,473,478],"649":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,178,184,186,189,195,199,211,222,224,225,226,227,230,260,267,272,277,279,284,291,319,321,334,340,342,350,357,362,365,367,368,369,370,373,395,398,400,414,416,419,423,426,430,441,457,460,461,468,469,471,472,473,478,503,516,521,528,537,550,561,565,567,581,584,587,593,594,614,615,628,630],"721":[6,9,12,18,22,55,62,73,80,83,85,87,91,99,119,121,124,130,131,134,139,141,142,149,160,164,166,169,171,178,184,186,189,195,199,211,222,224,225,226,227,230,260,267,272,277,279,284,291,319,321,334,340,342,350,357,362,365,367,368,369,370,373,395,398,400,414,416,419,423,426,430,441,457,460,461,468,469,471,472,473,478,503,516,521,528,537,550,561,565,567,581,584,587,593,594,614,615,628,630,658,663,666,689,693,699,701,713,715]},"guard":[468,395,473,471,469,461,472,430,426,419]},"ossuary":{"types":["ghost","ground","rock"],"wild":[28,31,34,51,76,94,105,139,141,142,185,195,208,213,219,222,232,248,260,292,302,306,323,330,337,338,340,344,346,348,354,369,389,409,411,423,426,429,442,445,450,464,472,473,476,477,478,479,526,530,537,553,558,563,565,567,593,609,618,623,660,681,689,697,699,703,709,711],"wildByCap":{"151":[28,31,34,51,76,94,95,105,112,139,141,142],"251":[28,31,34,51,76,94,105,112,139,141,142,185,195,200,207,208,213,219,221,222,232,248],"386":[28,31,34,51,76,94,105,112,139,141,142,185,195,200,207,208,213,219,221,222,232,248,260,292,299,302,306,323,330,337,338,340,344,346,348,354,356,369],"493":[28,31,34,51,76,94,105,139,141,142,185,195,208,213,219,222,232,248,260,292,302,306,323,330,337,338,340,344,346,348,354,369,389,409,411,423,426,429,442,445,450,464,472,473,476,477,478,479],"649":[28,31,34,51,76,94,105,139,141,142,185,195,208,213,219,222,232,248,260,292,302,306,323,330,337,338,340,344,346,348,354,369,389,409,411,423,426,429,442,445,450,464,472,473,476,477,478,479,526,530,537,553,558,563,565,567,593,609,618,623],"721":[28,31,34,51,76,94,105,139,141,142,185,195,208,213,219,222,232,248,260,292,302,306,323,330,337,338,340,344,346,348,354,369,389,409,411,423,426,429,442,445,450,464,472,473,476,477,478,479,526,530,537,553,558,563,565,567,593,609,618,623,660,681,689,697,699,703,709,711]},"guard":[445,464,473,389,450,476,477,472,426,409]},"hideout":{"types":["fighting","dark","normal"],"wild":[18,20,22,40,53,57,62,68,83,85,106,107,115,128,132,137,143,162,164,197,203,206,214,217,229,233,234,235,237,241,242,248,257,262,264,275,277,286,289,295,297,301,302,308,319,327,332,335,342,351,352,359,392,398,400,424,428,430,432,435,441,442,448,452,454,461,463,474,475,500,505,508,510,521,531,534,538,539,553,560,571,573,586,620,625,626,628,630,635,652,658,660,668,675,676,687,695,701],"wildByCap":{"151":[18,20,22,40,53,57,62,68,83,85,106,107,108,113,115,128,132,137,143],"251":[18,20,22,40,53,57,62,68,83,85,106,107,108,115,128,132,137,143,162,164,190,197,198,203,206,214,215,217,229,233,234,235,237,241,242,248],"386":[18,20,22,40,53,57,62,68,83,85,106,107,108,115,128,132,137,143,162,164,190,197,198,203,206,214,215,217,229,233,234,235,237,241,242,248,257,262,264,275,277,286,289,295,297,301,302,308,319,327,332,335,342,351,352,359],"493":[18,20,22,40,53,57,62,68,83,85,106,107,115,128,132,137,143,162,164,197,203,206,214,217,229,233,234,235,237,241,242,248,257,262,264,275,277,286,289,295,297,301,302,308,319,327,332,335,342,351,352,359,392,398,400,424,428,430,432,435,441,442,448,452,454,461,463,474,475],"649":[18,20,22,40,53,57,62,68,83,85,106,107,115,128,132,137,143,162,164,197,203,206,214,217,229,233,234,235,237,241,242,248,257,262,264,275,277,286,289,295,297,301,302,308,319,327,332,335,342,351,352,359,392,398,400,424,428,430,432,435,441,442,448,452,454,461,463,474,475,500,505,508,510,521,531,534,538,539,553,560,571,573,586,620,625,626,628,630,635],"721":[18,20,22,40,53,57,62,68,83,85,106,107,115,128,132,137,143,162,164,197,203,206,214,217,229,233,234,235,237,241,242,248,257,262,264,275,277,286,289,295,297,301,302,308,319,327,332,335,342,351,352,359,392,398,400,424,428,430,432,435,441,442,448,452,454,461,463,474,475,500,505,508,510,521,531,534,538,539,553,560,571,573,586,620,625,626,628,630,635,652,658,660,668,675,676,687,695,701]},"guard":[474,392,448,475,463,461,430,452,454,398]},"meteor":{"types":["dragon","fire","psychic"],"wild":[6,38,59,65,78,80,97,103,121,122,124,136,149,157,178,196,199,201,202,203,219,229,230,257,282,308,323,324,326,330,334,337,338,344,358,373,376,392,437,445,467,475,500,514,518,528,555,561,576,579,606,609,612,621,631,635,637,655,663,668,678,687,691,697,706,715],"wildByCap":{"151":[6,38,59,65,78,80,97,103,121,122,124,126,136,149],"251":[6,38,59,65,78,80,97,103,121,122,124,126,136,149,157,178,196,199,201,202,203,219,229,230],"386":[6,38,59,65,78,80,97,103,121,122,124,126,136,149,157,178,196,199,201,202,203,219,229,230,257,282,308,323,324,326,330,334,337,338,344,358,373,376],"493":[6,38,59,65,78,80,97,103,121,122,124,136,149,157,178,196,199,201,202,203,219,229,230,257,282,308,323,324,326,330,334,337,338,344,358,373,376,392,437,445,467,475],"649":[6,38,59,65,78,80,97,103,121,122,124,136,149,157,178,196,199,201,202,203,219,229,230,257,282,308,323,324,326,330,334,337,338,344,358,373,376,392,437,445,467,475,500,514,518,528,555,561,576,579,606,609,612,621,631,635,637],"721":[6,38,59,65,78,80,97,103,121,122,124,136,149,157,178,196,199,201,202,203,219,229,230,257,282,308,323,324,326,330,334,337,338,344,358,373,376,392,437,445,467,475,500,514,518,528,555,561,576,579,606,609,612,621,631,635,637,655,663,668,678,687,691,697,706,715]},"guard":[445,467,392,475,437]}},"wallSlow":[1.8,1.8,1.2,1],"wallFrom":{"25":40000,"50":35000,"75":30000,"100":25000,"150":10000},"startBonus":{"50":1.05,"75":1.1,"100":1.15,"150":1.3},"bands":[1,25,50,75,100,150,200,250],"shards":[1,1,1,1,2,2,2,2],"guardShards":[1,1,1,1,2,3,3,3],"wallRolls":2,"guardRolls":2,"gemPrice":[100,170,340,1000],"geodeUp":[0.1,0.06,0.03]}};

  const settings = root.POKECATCH_MODEL || require("./model-data.js");
  for (const id of settings.mega) {
    if (TABLES.dex[id]) Object.assign(TABLES.dex[id], settings.megaStats[id]);
  }
  for (const [key, move] of Object.entries(TABLES.moves)) {
    if (settings.blocked.includes(key)) move.bl = true;
    if (settings.effects[key]) {
      const [stName, rawCh] = settings.effects[key];
      move.st = move.p === 0 ? [stName, Math.min(move.a || rawCh, 75)] : [stName, rawCh];
    }
    if (settings.multi[key]) {
      [move.mh, move.bp] = settings.multi[key];
      if (move.mh === "2-5") move.mp = 2 * move.bp;
    }
  }

  // v0.6.422: each colour independently grants +1% per owned Rank V form (+20% for all 18).
  // The world-boss selector also names the normal form 49300. Keep a single dex entry.
  Object.defineProperty(TABLES.dex, 49300, { value: TABLES.dex[493] });
  Object.defineProperty(TABLES.zones, 49300, { value: TABLES.zones[493] });
  const ARCEUS_TOTAL_FORMS = 18;
  function isArceusId(id) {
    const n = Number(id);
    return n === 493 || (Number.isInteger(n) && n >= 49300 && n <= 49317);
  }
  function ugGodGroupKey(mon) {
    if (!mon || !isArceusId(mon.id)) return null;
    return mon.shiny ? "arceus:1" : "arceus:0";
  }
  const isBorrowedMon = sp => Boolean(sp?.lent || sp?.isLent || sp?.is_lent || sp?.borrowed || String(sp?.uid).startsWith("f:"));
  const isOwnedArceus = mon => mon && isArceusId(mon.id) && !mon.foe && !isBorrowedMon(mon) && mon.activity !== "trade";
  function countArceusR5Forms(mons, target = false) {
    if (!Array.isArray(mons) || !mons.length) return 0;
    const shiny = typeof target === "object" ? Boolean(target?.shiny) : Boolean(target);
    const forms = new Set();
    for (let i = 0; i < mons.length; i++) {
      const m = mons[i];
      if (!isOwnedArceus(m) || !!m.shiny !== shiny) continue;
      if (Math.floor(Number(m.rank) || 0) >= 5) forms.add(+m.id === 49300 ? 493 : +m.id);
    }
    return forms.size;
  }
  // With a roster, recompute by colour. Numeric counts and precomputed bonuses are already per colour.
  function computeGodStat(mon, ownedR5Count) {
    if (!isOwnedArceus(mon)) return 0;
    if (Array.isArray(ownedR5Count)) {
      ownedR5Count = countArceusR5Forms(ownedR5Count, mon);
    } else if (mon.godStat != null && Number.isFinite(Number(mon.godStat))) {
      return Math.max(0, Number(mon.godStat));
    }
    const cnt = ownedR5Count != null
      ? Math.max(0, Math.floor(Number(ownedR5Count) || 0))
      : (mon.arceusR5Count != null ? Math.max(0, Math.floor(Number(mon.arceusR5Count) || 0)) : 0);
    if (cnt <= 0) return 0;
    const formStat = settings.ARCEUS_FORM_STAT ?? 0.01;
    const allStat = settings.ARCEUS_ALL_STAT ?? 0.2;
    return cnt >= ARCEUS_TOTAL_FORMS ? allStat : cnt * formStat;
  }

  // Exact live v0.6.40 FORMS.single, CONFIG.TEAM_APART, SPECIALS.noShiny, and team legality rules (Bn / ho / So / Vo)
  const SINGLE_FORMS = [386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720];
  const SINGLE_FORM_SET = new Set(SINGLE_FORMS);
  const TEAM_APART = [[643, 64602], [644, 64601]];
  const NO_SHINY_IDS = [90125, 90225];
  const NO_SHINY_SET = new Set(NO_SHINY_IDS);

  function canBeShiny(id) {
    const n = Number(id);
    return !NO_SHINY_SET.has(n) && !settings.specials?.[n]?.noShiny;
  }

  let _allDexIdsCache = null;
  function allDexIds() {
    if (!_allDexIdsCache) {
      _allDexIdsCache = Object.keys(TABLES.dex).map(Number).sort((a, b) => a - b);
    }
    return _allDexIdsCache.slice();
  }

  const _combatDexCache = new Map();
  function combatDexIds(opts) {
    const viableOnly = Boolean(opts && opts.viableOnly);
    const includeSpecials = Boolean(opts && opts.includeSpecials);
    const key = (viableOnly ? 2 : 0) | (includeSpecials ? 1 : 0);
    if (_combatDexCache.has(key)) return _combatDexCache.get(key).slice();
    const nextMap = settings.next || {};
    const ids = allDexIds();
    const out = [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (id >= 90000) {
        if (includeSpecials && !viableOnly) out.push(id);
        continue;
      }
      const d = TABLES.dex[id];
      if (!d || !d.b || !d.t) continue;
      const mega = isMegaId(id);
      if (id > 1000 && !mega) {
        const base = Math.floor(id / 100);
        const bd = TABLES.dex[base];
        if (bd &&
          bd.b.length === d.b.length && bd.b.every((v, idx) => v === d.b[idx]) &&
          bd.t.length === d.t.length && bd.t.every((v, idx) => v === d.t[idx]) &&
          bd.m.length === d.m.length && bd.m.every((p, idx) => p[0] === d.m[idx][0] && p[1] === d.m[idx][1])) {
          continue;
        }
      }
      if (viableOnly) {
        const bst = d.b[0] + d.b[1] + d.b[2] + d.b[3] + d.b[4] + d.b[5];
        const baseId = id > 1000 && !mega ? Math.floor(id / 100) : id;
        const isFinal = !nextMap[baseId];
        if (!mega && !d.l && !isFinal && bst < 450) continue;
      }
      out.push(id);
    }
    _combatDexCache.set(key, out);
    return out.slice();
  }

  function isMegaId(id) {
    return Boolean(settings.megaStats && settings.megaStats[Number(id)]);
  }

  function singleFormOf(id) {
    const n = Number(id);
    if (!Number.isFinite(n) || isMegaId(n)) return null;
    const b = n > 1000 ? Math.floor(n / 100) : n;
    return SINGLE_FORM_SET.has(b) ? b : null;
  }

  function conflictsTeamApart(idA, idB) {
    const a = Number(idA);
    const b = Number(idB);
    for (let i = 0; i < TEAM_APART.length; i++) {
      const [x, y] = TEAM_APART[i];
      if (Array.isArray(y)) {
        if ((a === x && y.includes(b)) || (b === x && y.includes(a))) return true;
      } else if ((a === x && b === y) || (a === y && b === x)) {
        return true;
      }
    }
    return false;
  }

  function teamSlotKeyFast(mon, elite, allowMultiMega) {
    if (!mon || mon.id == null) return null;
    const id = Number(mon.id);
    if (isMegaId(id)) {
      if (!allowMultiMega) return "mega";
      return elite ? `sp:${id}` : `${mon.shiny ? "s:" : "n:"}${id}`;
    }
    const sf = singleFormOf(id);
    if (sf !== null) return `sf:${sf}`;
    return elite ? `sp:${id}` : `${mon.shiny ? "s:" : "n:"}${id}`;
  }

  function teamSlotKey(mon, opts) {
    return teamSlotKeyFast(mon, Boolean(opts && opts.elite), Boolean(opts && opts.allowMultiMega));
  }

  function isLegalAddition(team, cand, opts) {
    if (!cand || cand.id == null) return false;
    const list = team || [];
    if (opts?.underground && ugLoan(cand) && list.some(ugLoan)) return false;
    const elite = Boolean(opts && opts.elite);
    const allowMultiMega = Boolean(opts && opts.allowMultiMega);
    const allowDupSpecies = Boolean(opts && opts.allowDupSpecies);
    const ignoreTeamApart = Boolean(opts && opts.ignoreTeamApart);
    const maxLeg = opts && opts.maxLeg !== undefined
      ? Number(opts.maxLeg)
      : (elite ? (settings.ELITE?.LEGENDS ?? 1) : Infinity);

    if (Number.isFinite(maxLeg) && TABLES.dex[cand.id]?.l) {
      let legCnt = 0;
      for (let i = 0; i < list.length; i++) {
        if (list[i] && TABLES.dex[list[i].id]?.l) legCnt++;
      }
      if (legCnt >= maxLeg) return false;
    }

    const candKey = allowDupSpecies
      ? (!allowMultiMega && isMegaId(cand.id) ? "mega" : null)
      : teamSlotKeyFast(cand, elite, allowMultiMega);
    const candPhysUid = cand.sourceUid != null
      ? String(cand.sourceUid)
      : (cand.uid != null ? String(cand.uid).replace(/:unequip$/, "") : null);

    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m) continue;
      if (m === cand) return false;
      if (cand.uid != null && m.uid != null && cand.uid === m.uid) return false;
      if (cand._instanceKey != null && m._instanceKey != null && cand._instanceKey === m._instanceKey) return false;
      const mPhysUid = m.sourceUid != null
        ? String(m.sourceUid)
        : (m.uid != null ? String(m.uid).replace(/:unequip$/, "") : null);
      if (candPhysUid && mPhysUid && candPhysUid === mPhysUid) return false;
      if (!ignoreTeamApart && conflictsTeamApart(m.id, cand.id)) return false;
      if (candKey !== null) {
        const mKey = allowDupSpecies
          ? (!allowMultiMega && isMegaId(m.id) ? "mega" : null)
          : teamSlotKeyFast(m, elite, allowMultiMega);
        if (mKey === candKey) return false;
      }
    }
    return true;
  }

  const TYPE_CHART = {
    normal: { rock: 0.5, ghost: 0, steel: 0.5 },
    fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
    water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
    electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
    grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
    ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
    fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
    poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
    ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
    flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
    psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
    bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
    rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
    ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
    dragon: { dragon: 2, steel: 0.5, fairy: 0 },
    dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
    steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
    fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 }
  };

  const WEATHER_DMG = {
    rain: { water: 1.1, fire: 0.9 },
    storm: { water: 1.1, electric: 1.1, fire: 0.9 },
    sun: { fire: 1.1, water: 0.9 },
    fog: { ghost: 1.1 },
    blizzard: { ice: 1.1, fire: 0.9 },
    gale: { flying: 1.1 },
    psyche: { psychic: 1.1 }
  };
  const NIGHT_DMG = { ghost: 1.1, dark: 1.1 };
  const MULTI_HIT_ODDS = [0.35, 0.35, 0.15, 0.15];
  const STAT_DEBUFF = { burn: ["atk", 0.75], poison: ["spa", 0.75], sleep: ["def", 0.75], freeze: ["spd", 0.75] };
  const ELITE_HURT = { 0: 60, 1: 44, 2: 48, 3: 52, 4: 56, 5: 60 };
  const ELITE_RESIST = { 0: 1, 1: 0.92, 2: 0.84, 3: 0.76, 4: 0.68, 5: 0.60 };
  const ELITE_BASE = settings.ELITE?.BASE || { hp: 2.7, power: 1 };
  const ELITE_CHROMA_STAT = settings.ELITE?.CHROMA?.STAT ?? 0.15;
  const TOWER_SHINY = settings.TOWER?.SHINY || { FLOORS: [201, 211, 221], STAT: 15 };
  const MOVE_POWER_OVERRIDES = {
    "seismic-toss": 60, "night-shade": 60, "dragon-rage": 60, "sonic-boom": 40, psywave: 50,
    "super-fang": 60, bide: 0, magnitude: 70, flail: 40, reversal: 40, present: 40,
    "hidden-power": 60, "beat-up": 30, "heavy-slam": 80, "heat-crash": 80, "crush-grip": 100,
    "low-kick": 60, "grass-knot": 60, "gyro-ball": 60, "electro-ball": 60, fling: 40,
    "roar-of-time": 100, "prismatic-laser": 100, eternabeam: 100, "meteor-assault": 100,
    "rock-wrecker": 100, "blast-burn": 100, "hydro-cannon": 100, "frenzy-plant": 100,
    "hyper-beam": 90, "giga-impact": 90, "blue-flare": 140
  };
  const SIGNATURE_POWER = {
    psystrike: 130, aeroblast: 150, "sacred-fire": 160, "origin-pulse": 160,
    "roar-of-time": 140, "spacial-rend": 140, "magma-storm": 140, "mist-ball": 130,
    "luster-purge": 130, "secret-sword": 130, "sacred-sword": 130, "oblivion-wing": 150,
    "thousand-arrows": 110, "thousand-waves": 110, "lands-wrath": 110, "core-enforcer": 130,
    "diamond-storm": 130, "hyperspace-hole": 130, "hyperspace-fury": 105,
    "crush-grip": 120, geomancy: 130
  };
  const POWER_IF = {
    hex: { foe: ["burn", "poison", "paralysis", "sleep", "freeze"] },
    venoshock: { foe: ["poison"] },
    facade: { self: ["burn", "poison", "paralysis"], fullAtk: true },
    brine: { half: true },
    "wake-up-slap": { foe: ["sleep"], cure: true },
    "smelling-salts": { foe: ["paralysis"], cure: true }
  };
  const POWER_HP = {
    eruption: { user: true },
    "water-spout": { user: true },
    "crush-grip": { foe: true },
    flail: { low: [[1, 200], [4, 150], [9, 100], [16, 80], [32, 40], [48, 20]] },
    reversal: { low: [[1, 200], [4, 150], [9, 100], [16, 80], [32, 40], [48, 20]] }
  };
  const POWER_HP_MEAN = settings.POWER_HP_MEAN ?? 0.6;
  const MEGA_CHAPTER_RAIDS = [
    { key: "slowbronite", mega: 70801, reg: "kanto", when: "rain", power: 0.761, hp: 5.53 },
    { key: "gyaradosite", mega: 71301, reg: "johto", when: "storm", power: 0.421, hp: 4.41 },
    { key: "absolite", mega: 73591, reg: "hoenn", when: "storm", power: 0.901, hp: 7.09 },
    { key: "abomasite", mega: 74601, reg: "sinnoh", when: "blizzard", power: 0.802, hp: 9.29 },
    { key: "pidgeotite", mega: 70181, reg: "kanto", when: "gale", power: 0.731, hp: 5.9 },
    { key: "manectite", mega: 73101, reg: "hoenn", when: "storm", power: 2.215, hp: 6.72 },
    { key: "altarianite", mega: 73341, reg: "hoenn", when: "gale", power: 0.878, hp: 4.62 },
    { key: "glalitite", mega: 73621, reg: "hoenn", when: "snow", power: 0.992, hp: 6.56 },
    { key: "sharpedonite", mega: 73191, reg: "hoenn", when: "rain", power: 0.448, hp: 11.9 },
    { key: "lucarionite", mega: 74481, reg: "kalos", when: null, power: 0.447, hp: 8.12, shiny: true }
  ];
  // Live v0.6.422 LegendZones.ELITE_ADJ (89 entries, per-tier [hpMult, powerMult] tuples for Elite I-V).
  const ELITE_ADJ = {"144":[[2.322,0.952],[1.906,1.243],[1.763,1.499],[1.613,1.738],[1.452,1.92]],"145":[[1.719,0.867],[1.523,1.051],[1.354,1.263],[1.086,1.598],[0.998,1.67]],"146":[[2.565,0.654],[2.303,0.789],[1.889,1.09],[1.873,1.114],[1.579,1.291]],"150":[[1.061,1.206],[0.981,1.416],[0.922,1.328],[0.811,1.506],[0.718,1.63]],"151":[[1.119,1.643],[0.934,2.187],[0.885,2.341],[0.795,2.544],[0.716,2.561]],"243":[[1.609,1.767],[1.546,1.902],[1.403,2.313],[1.311,2.555],[1.141,2.811]],"244":[[1.471,1.234],[1.323,1.525],[1.153,1.919],[1.044,2.252],[0.971,2.275]],"245":[[1.003,1.334],[0.872,1.722],[0.777,2.133],[0.587,3.025],[0.614,2.749]],"249":[[0.93,1.315],[0.829,1.561],[0.808,1.762],[0.654,2.223],[0.579,2.474]],"250":[[3.004,0.898],[2.481,1.205],[2.269,1.536],[2.03,1.712],[1.804,1.854]],"251":[[1.581,1.33],[1.413,1.559],[1.292,1.888],[1.155,2.263],[1.03,2.458]],"377":[[1.329,1.419],[1.139,1.888],[1.041,2.315],[0.963,2.524],[0.861,2.6]],"378":[[1.734,1.075],[1.412,1.776],[1.278,2.138],[1.148,2.298],[1.046,2.338]],"379":[[1.124,2.251],[1.06,2.563],[0.963,3.038],[0.834,3.433],[0.783,3.465]],"380":[[1.416,1.078],[1.299,1.276],[1.015,1.808],[0.927,1.97],[0.839,2.018]],"381":[[1.255,1.217],[1.134,1.422],[1.026,1.77],[0.927,1.936],[0.838,2.026]],"382":[[1.294,0.799],[1.199,0.914],[1.084,1.117],[1.02,1.254],[0.905,1.334]],"383":[[1.601,0.744],[1.494,0.861],[1.325,0.966],[1.189,0.984],[1.03,1.136]],"384":[[1.963,0.749],[1.821,0.881],[1.63,0.993],[1.54,1.09],[1.28,1.253]],"385":[[1.473,1.386],[1.303,1.733],[1.136,2.098],[1.048,2.152],[0.871,2.53]],"386":[[3.209,1.151],[2.886,1.442],[2.574,1.867],[2.297,2.216],[2.07,2.596]],"480":[[1.037,3.14],[0.926,3.863],[0.802,4.574],[0.75,4.55],[0.673,4.756]],"481":[[1.154,2.935],[1.035,3.523],[0.927,3.871],[0.844,4.106],[0.745,4.402]],"482":[[1.634,2.013],[1.57,2.346],[1.417,2.876],[1.294,3.1],[1.157,3.18]],"483":[[1.191,0.515],[0.969,0.686],[0.933,0.701],[0.844,0.744],[0.766,0.766]],"484":[[1.057,0.665],[0.881,0.829],[0.783,0.972],[0.72,1.017],[0.64,1.075]],"485":[[1.775,1.206],[1.714,1.39],[1.527,1.621],[1.465,1.665],[1.264,1.827]],"486":[[1.112,0.617],[0.999,0.773],[0.901,0.984],[0.839,1.157],[0.767,1.164]],"487":[[0.907,0.712],[0.783,0.898],[0.753,1.074],[0.628,1.283],[0.59,1.304]],"488":[[0.833,2.352],[0.747,2.843],[0.611,3.714],[0.548,4.082],[0.483,4.595]],"491":[[1.873,1.845],[1.649,2.226],[1.475,2.705],[1.223,3.318],[1.116,3.486]],"492":[[1.487,3.198],[1.317,3.967],[1.19,4.111],[1.046,4.634],[1.016,4.861]],"493":[[0.81,1.223],[0.81,1.223],[0.81,1.223],[0.81,1.223],[0.81,1.223]],"494":[[1.244,1.008],[1.102,1.275],[0.983,1.686],[0.963,1.645],[0.846,1.761]],"638":[[2.086,1.104],[1.984,1.462],[1.833,1.756],[1.483,2.101],[1.417,2.059]],"639":[[1.736,1.006],[1.54,1.187],[1.369,1.496],[1.224,1.691],[1.064,1.853]],"640":[[3.235,1.632],[2.866,1.952],[2.619,2.349],[2.323,2.686],[2.053,2.682]],"641":[[2.044,0.977],[1.831,1.17],[1.805,1.31],[1.501,1.615],[1.42,1.674]],"642":[[1.894,0.918],[1.802,1.103],[1.623,1.347],[1.424,1.496],[1.3,1.553]],"643":[[1.164,0.68],[1.036,0.818],[0.936,0.999],[0.837,1.084],[0.726,1.107]],"644":[[1.07,0.734],[0.952,0.9],[0.88,1.097],[0.744,1.392],[0.658,1.509]],"645":[[3.311,0.613],[2.958,0.734],[2.579,0.892],[2.465,0.952],[2.097,1.077]],"646":[[0.933,1.13],[0.865,1.243],[0.78,1.519],[0.664,1.889],[0.596,2.093]],"647":[[1.448,1.494],[1.304,1.84],[1.175,2.087],[1.085,2.372],[0.913,2.758]],"648":[[1.13,1.268],[1.064,1.44],[0.942,1.759],[0.854,1.94],[0.771,2.114]],"649":[[4.199,0.925],[3.285,1.281],[3.451,1.344],[2.691,1.756],[2.721,1.678]],"716":[[1.12,1.021],[0.991,1.28],[0.864,1.595],[0.786,1.747],[0.741,1.804]],"717":[[1.206,0.795],[1.084,0.965],[0.947,1.262],[0.857,1.41],[0.801,1.462]],"718":[[2.304,0.858],[2.019,1.321],[1.931,1.45],[1.546,1.856],[1.507,1.784]],"719":[[2.077,1.372],[1.85,1.639],[1.68,2.018],[1.579,2.25],[1.383,2.492]],"720":[[4.021,1.149],[3.367,1.457],[3.03,1.776],[2.732,2.032],[2.399,2.217]],"721":[[1.106,1.252],[0.993,1.531],[0.843,1.957],[0.819,2.105],[0.747,2.236]],"38601":[[7.803,0.829],[6.681,1.031],[6.277,1.228],[5.742,1.418],[4.619,1.593]],"38602":[[1.098,2.506],[0.977,2.935],[0.884,3.65],[0.801,4.059],[0.709,4.142]],"38603":[[1.909,1.938],[1.705,2.333],[1.529,2.813],[1.37,3.081],[1.218,3.311]],"48701":[[1.056,0.584],[0.921,0.74],[0.883,0.88],[0.739,1.13],[0.664,1.208]],"49201":[[2.193,1.689],[1.956,2.087],[1.863,2.356],[1.554,2.61],[1.364,2.816]],"49301":[[0.847,1.638],[0.847,1.638],[0.847,1.638],[0.847,1.638],[0.847,1.638]],"49302":[[0.79,1.781],[0.79,1.781],[0.79,1.781],[0.79,1.781],[0.79,1.781]],"49303":[[1.021,2.203],[1.021,2.203],[1.021,2.203],[1.021,2.203],[1.021,2.203]],"49304":[[0.748,1.369],[0.748,1.369],[0.748,1.369],[0.748,1.369],[0.748,1.369]],"49305":[[1.062,1.207],[1.062,1.207],[1.062,1.207],[1.062,1.207],[1.062,1.207]],"49306":[[0.806,2.465],[0.806,2.465],[0.806,2.465],[0.806,2.465],[0.806,2.465]],"49307":[[0.784,1.308],[0.784,1.308],[0.784,1.308],[0.784,1.308],[0.784,1.308]],"49308":[[0.825,1.752],[0.825,1.752],[0.825,1.752],[0.825,1.752],[0.825,1.752]],"49309":[[0.771,1.12],[0.771,1.12],[0.771,1.12],[0.771,1.12],[0.771,1.12]],"49310":[[0.808,1.197],[0.808,1.197],[0.808,1.197],[0.808,1.197],[0.808,1.197]],"49311":[[0.935,1.934],[0.935,1.934],[0.935,1.934],[0.935,1.934],[0.935,1.934]],"49312":[[0.889,1.322],[0.889,1.322],[0.889,1.322],[0.889,1.322],[0.889,1.322]],"49313":[[0.711,1.25],[0.711,1.25],[0.711,1.25],[0.711,1.25],[0.711,1.25]],"49314":[[0.665,1.528],[0.665,1.528],[0.665,1.528],[0.665,1.528],[0.665,1.528]],"49315":[[0.805,1.528],[0.805,1.528],[0.805,1.528],[0.805,1.528],[0.805,1.528]],"49316":[[0.997,1.794],[0.997,1.794],[0.997,1.794],[0.997,1.794],[0.997,1.794]],"49317":[[0.688,1.691],[0.688,1.691],[0.688,1.691],[0.688,1.691],[0.688,1.691]],"64101":[[1.908,1.009],[1.686,1.23],[1.566,1.45],[1.37,1.673],[1.194,1.868]],"64201":[[2.162,0.66],[1.816,0.827],[1.609,1.004],[1.434,1.182],[1.263,1.265]],"64501":[[4.003,0.4],[3.268,0.527],[2.92,0.638],[2.66,0.729],[2.36,0.784]],"64601":[[0.925,0.966],[0.814,1.178],[0.76,1.387],[0.657,1.666],[0.599,1.724]],"64602":[[1.477,0.374],[1.09,0.556],[0.953,0.723],[0.861,0.857],[0.874,0.813]],"64801":[[1.534,1.378],[1.373,1.648],[1.226,2.063],[1.076,2.363],[0.973,2.449]],"71501":[[1.011,0.864],[0.907,1.041],[0.819,1.269],[0.728,1.464],[0.641,1.612]],"71502":[[1.961,0.553],[1.746,0.663],[1.552,0.77],[1.38,0.822],[1.235,0.859]],"72001":[[2.581,0.74],[2.43,0.85],[2.212,1.032],[1.979,1.135],[1.839,1.181]],"73801":[[1.086,0.728],[0.959,0.91],[0.862,1.101],[0.754,1.279],[0.671,1.38]],"73811":[[1.522,0.533],[1.356,0.657],[1.222,0.869],[1.081,1.025],[0.974,1.121]],"73821":[[1.449,0.486],[1.304,0.572],[1.152,0.706],[1.026,0.797],[0.914,0.859]],"73831":[[1.563,0.393],[1.38,0.474],[1.233,0.584],[1.089,0.675],[0.966,0.721]],"73841":[[1.295,0.554],[1.163,0.648],[1.05,0.778],[0.937,0.916],[0.84,1.003]],"77191":[[1.967,0.777],[1.761,0.934],[1.582,1.1],[1.412,1.264],[1.272,1.364]]};
  // Live v0.6.422 LegendZones.ELITE_CHROMA (90 entries, [hpMult, powerMult] applied on Capture ✨ / tier 6 + ELITE.CHROMA.STAT=0.15).
  // Douse Drive (64901) has its own Chroma adjustment. The other drives inherit Genesect (649).
  const ELITE_CHROMA = {"144":[0.843,0.778],"145":[0.894,0.742],"146":[0.813,0.821],"150":[0.792,0.861],"151":[0.842,0.805],"243":[0.832,0.798],"244":[0.839,0.753],"245":[0.836,0.772],"249":[0.816,0.808],"250":[0.83,0.809],"251":[0.815,0.815],"377":[0.787,0.859],"378":[0.806,0.829],"379":[0.801,0.824],"380":[0.909,0.734],"381":[0.78,0.86],"382":[0.811,0.826],"383":[0.866,0.769],"384":[0.82,0.819],"385":[0.889,0.773],"386":[0.822,0.789],"480":[0.795,0.874],"481":[0.843,0.795],"482":[0.826,0.838],"483":[0.802,0.811],"484":[0.777,0.864],"485":[0.801,0.836],"486":[0.82,0.796],"487":[0.822,0.808],"488":[0.848,0.796],"491":[0.792,0.846],"492":[0.784,0.842],"493":[0.79,0.889],"494":[0.779,0.834],"638":[0.756,0.865],"639":[0.835,0.794],"640":[0.801,0.831],"641":[0.799,0.835],"642":[0.799,0.825],"643":[0.912,0.699],"644":[0.772,0.871],"645":[0.782,0.88],"646":[0.84,0.792],"647":[0.794,0.841],"648":[0.868,0.759],"649":[0.807,0.809],"716":[0.8,0.849],"717":[0.835,0.799],"718":[0.766,0.891],"719":[0.813,0.83],"720":[0.825,0.823],"721":[0.807,0.824],"38601":[0.864,0.765],"38602":[0.784,1.244],"38603":[0.793,1.14],"48701":[0.893,0.757],"49201":[0.812,0.816],"49301":[0.769,0.933],"49302":[0.796,0.896],"49303":[0.787,0.926],"49304":[0.78,0.93],"49305":[0.756,0.937],"49306":[0.782,0.9],"49307":[0.789,0.887],"49308":[0.802,0.875],"49309":[0.759,0.943],"49310":[0.784,0.899],"49311":[0.786,0.934],"49312":[0.78,0.971],"49313":[0.783,0.94],"49314":[0.765,0.972],"49315":[0.788,0.886],"49316":[0.777,0.905],"49317":[0.792,0.908],"64101":[0.869,0.77],"64201":[0.777,0.877],"64501":[0.795,0.859],"64601":[0.812,0.813],"64602":[0.799,0.825],"64801":[0.816,0.82],"64901":[0.807,0.429],"71501":[0.785,0.846],"71502":[0.782,0.858],"72001":[0.799,0.887],"73801":[0.779,0.866],"73811":[0.786,0.855],"73821":[0.793,0.837],"73831":[0.789,0.859],"73841":[0.78,0.851],"77191":[0.786,0.834]};
  // Derive the combat and preview values from the live tables. Keep tier 0 and Mega Chapters intact.
  const WORLD_BOSS_HP = [1.6, 1.41, 1.25, 1.11, 1, 1];
  const WORLD_BOSS_POWER = [0.505, 0.618, 0.767, 0.877, 0.96, 0.885];
  for (const [id, z] of Object.entries(TABLES.zones)) {
    const tiers = ELITE_ADJ[id] || ELITE_ADJ[z.zid] || ELITE_ADJ[z.chromaOf];
    if (!tiers) continue;
    const chroma = ELITE_CHROMA[id] || ELITE_CHROMA[z.zid] || ELITE_CHROMA[z.chromaOf] || [1, 1];
    for (let i = 0; i < 6; i++) {
      const [hp, power] = tiers[Math.min(i, 4)];
      z.knobs[i + 1] = {
        hp: ELITE_BASE.hp * hp * (i === 5 ? chroma[0] : 1) * (z.wb ? WORLD_BOSS_HP[i] : 1),
        power: ELITE_BASE.power * power * (i === 5 ? chroma[1] : 1) * (z.wb ? WORLD_BOSS_POWER[i] : 1)
      };
    }
  }
  const FADE = { sleep: [2, 1], freeze: [2, 1], paralysis: [3, 2, 1] };
  const RESIST_ON = { sleep: 1, freeze: 1, paralysis: 1 };

  const TYPE_NAMES = Object.keys(TYPE_CHART);
  const TYPE_ID = Object.create(null);
  for (let i = 0; i < TYPE_NAMES.length; i++) TYPE_ID[TYPE_NAMES[i]] = i;
  const TYPE_MAT = new Float64Array(TYPE_NAMES.length * TYPE_NAMES.length);
  TYPE_MAT.fill(1);
  for (let a = 0; a < TYPE_NAMES.length; a++) {
    const row = TYPE_CHART[TYPE_NAMES[a]];
    const off = a * TYPE_NAMES.length;
    for (let d = 0; d < TYPE_NAMES.length; d++) {
      const v = row[TYPE_NAMES[d]];
      if (v !== undefined) TYPE_MAT[off + d] = v;
    }
  }
  const TYPE_COUNT = TYPE_NAMES.length;
  const TYPE_ID_FIRE = TYPE_ID.fire;
  const TYPE_ID_POISON = TYPE_ID.poison;
  const TYPE_ID_STEEL = TYPE_ID.steel;
  const TYPE_ID_ICE = TYPE_ID.ice;
  const TYPE_ID_ELECTRIC = TYPE_ID.electric;
  const TBIT_FIRE = 1 << TYPE_ID_FIRE;
  const TBIT_POISON_STEEL = (1 << TYPE_ID_POISON) | (1 << TYPE_ID_STEEL);
  const TBIT_ICE = 1 << TYPE_ID_ICE;
  const TBIT_ELECTRIC = 1 << TYPE_ID_ELECTRIC;
  const STATUS_CODE_MAP = { burn: 1, poison: 2, freeze: 3, sleep: 4, paralysis: 5, confusion: 6, tri: 7 };
  const TRI_STATUSES = ["burn", "paralysis", "freeze"];
  const LV_GAP_LUT = new Float64Array(201);
  for (let d = -100; d <= 100; d++) LV_GAP_LUT[d + 100] = d === 0 ? 1 : Math.pow(1.06, d);
  function lvGapFast(aLv, dLv) {
    const diff = aLv - dLv;
    if (diff === 0) return 1;
    if (diff >= -100 && diff <= 100) return LV_GAP_LUT[diff + 100];
    return Math.pow(1.06, diff);
  }
  const DEX_TYPE_META = new Map();
  function getDexTypeMeta(id, typesFallback) {
    let m = DEX_TYPE_META.get(id);
    if (m) return m;
    const ts = TABLES.dex[id]?.t || typesFallback;
    const len = ts ? ts.length : 0;
    const t0 = len > 0 && TYPE_ID[ts[0]] !== undefined ? TYPE_ID[ts[0]] : -1;
    const t1 = len === 2 && TYPE_ID[ts[1]] !== undefined ? TYPE_ID[ts[1]] : -1;
    const fast = len > 0 && len <= 2 && t0 >= 0 && (len === 1 || t1 >= 0);
    let mask = 0;
    for (let i = 0; i < len; i++) {
      const ti = TYPE_ID[ts[i]];
      if (ti !== undefined) mask |= (1 << ti);
    }
    m = { t0: fast ? t0 : -1, t1: fast ? t1 : -1, typeMask: mask };
    if (TABLES.dex[id]) DEX_TYPE_META.set(id, m);
    return m;
  }

  const STRUGGLE = {
    key: "struggle", t: "normal", ti: TYPE_ID.normal, c: "p", isPhys: true,
    p: 50, a: 98.18, mp: 50, mh: null, bp: 50, st: null, stCode: 0, stChance: 0,
    dr: 0, stabEnv: 1, isStab: false, typeless: true
  };

  function typeEff(atkType, defTypes) {
    let m = 1;
    const row = TYPE_CHART[atkType];
    if (row) {
      for (let i = 0; i < defTypes.length; i++) {
        const v = row[defTypes[i]];
        if (v !== undefined) m *= v;
      }
    }
    return m;
  }

  // Exact live v0.6.332 WEATHER.damageOf(node) = node?.weatherDamage || WEATHER.TYPES[weather]?.damage || {}
  // Per-boss weatherDamage takes strict precedence over WEATHER_DMG[weather] (replaces, never stacks).
  function weatherDamageOf(weatherOrNode, weatherDamage) {
    if (weatherOrNode && typeof weatherOrNode === "object") {
      if (weatherOrNode.weatherDamage) return weatherOrNode.weatherDamage;
      const w = weatherOrNode.weather;
      return (w && WEATHER_DMG[w]) ? WEATHER_DMG[w] : {};
    }
    if (weatherDamage && typeof weatherDamage === "object") return weatherDamage;
    return (weatherOrNode && WEATHER_DMG[weatherOrNode]) ? WEATHER_DMG[weatherOrNode] : {};
  }

  function zoneNightHere(z) {
    return Boolean(z && (z.night || z.when === "night" || z.moon));
  }

  // Exact live v0.6.332 WEATHER.nightHere(node):
  // Night +10% Ghost/Dark applies ONLY in normal adventure chapters / League (no zone/tower/event/sandbox)
  // and night/moon LegendZones (node.night || C.night || C.when === "night" || C.moon, incl. 488 Cresselia & 491 Darkrai).
  // Returns false in Underground (sandbox), Tower, CandyRun, Raids, WorldBoss, BlocBoss, MegaRaid, and non-night/non-moon LegendZones.
  function nightHere(node, ctx) {
    const zRef = ctx && ctx.zone != null ? ctx.zone : (node && node.zone != null ? node.zone : null);
    const z = zRef && typeof zRef === "object" ? zRef : (zRef != null ? TABLES.zones[zRef] : null);
    if ((node && node.night) || zoneNightHere(z)) return true;
    if (zRef != null) return false;
    if (ctx && (ctx.tower || ctx.candy || ctx.event || ctx.raid || ctx.worldBoss || ctx.blocBoss || ctx.megaRaid || ctx.underground || ctx.sandbox)) return false;
    if (node && (node.tower || node.candy || node.event || node.raid || node.worldBoss || node.blocBoss || node.megaRaid || node.underground || node.sandbox)) return false;
    return Boolean(ctx && (ctx.isNight ?? ctx.night));
  }

  function envMult(weather, isNight, moveType, weatherDamage) {
    const wd = weatherDamageOf(weather, weatherDamage);
    const wm = wd && wd[moveType] != null ? wd[moveType] : 1;
    const nm = isNight && NIGHT_DMG[moveType] ? NIGHT_DMG[moveType] : 1;
    return wm * nm;
  }

  function tasteMult(taste, stat) {
    if (!taste || typeof taste !== "object") return 1;
    const upObj = taste.up || taste;
    const lv = Math.min(Math.max(Number(upObj[stat] || 0), 0), 25);
    const m = lv / 25;
    const up = 0.2 * (0.6 * (1 - (1 - m) * (1 - m)) + 0.4 * m);
    return 1 + up - (taste.h === stat ? 0.2 : 0);
  }

  const ELITE_OVER = settings.ELITE?.OVER ?? 0.1; // v0.6.231 CONFIG.ELITE.OVER: 精英阶超阶软上限（超出目标阶每阶仅保留 10%）

  // Exact live v0.6.332 Game.shinyStat (Ea) + FriendLend/SaveWire sb:
  // - FriendLend shiny lent copies (mon.lent && mon.shiny && mon.sb != null) use sb/100 (clamped to SHINY_DEX.MAX),
  //   with safe fallback to mon.shinyBonus or SHINY_STAT_BONUS (0.10) when sb is absent.
  // - Owned copies honor explicit mon.shinyBonus, else mon.sb/100 when present, else defaultBonus (0.10).
  // - SPECIALS.noShiny (90125, 90225) can never receive shiny bonuses.
  function resolveShinyBonus(mon, defaultBonus) {
    if (!mon || !mon.shiny || !canBeShiny(mon.id)) return 0;
    const maxB = settings.SHINY_DEX?.MAX ?? settings.combat?.SHINY_DEX?.MAX ?? 0.2;
    const fallback = defaultBonus !== undefined
      ? Number(defaultBonus)
      : (settings.combat?.SHINY_STAT_BONUS ?? settings.SHINY_STAT_BONUS ?? 0.1);
    const hasSb = mon.sb !== undefined && mon.sb !== null && mon.sb !== "" && Number.isFinite(Number(mon.sb)) && Number(mon.sb) >= 0;
    const hasExplicit = mon.shinyBonus !== undefined && mon.shinyBonus !== null && Number.isFinite(Number(mon.shinyBonus));
    if (mon.foe) {
      if (hasSb) return Math.max(0, Number(mon.sb) / 100);
      if (hasExplicit) return Math.max(0, Number(mon.shinyBonus));
      return mon.chroma ? ELITE_CHROMA_STAT : (Number.isFinite(fallback) ? fallback : 0.1);
    }
    if (mon.lent || mon.isLent || mon.is_lent) {
      if (hasSb) return Math.max(0, Math.min(maxB, Number(mon.sb) / 100));
      if (hasExplicit) return Math.max(0, Math.min(maxB, Number(mon.shinyBonus)));
      return Math.max(0, Math.min(maxB, Number.isFinite(fallback) ? fallback : 0.1));
    }
    if (hasExplicit) return Math.max(0, Math.min(maxB, Number(mon.shinyBonus)));
    if (hasSb) return Math.max(0, Math.min(maxB, Number(mon.sb) / 100));
    return Math.max(0, Math.min(maxB, Number.isFinite(fallback) ? fallback : 0.1));
  }

  function computeStats(mon) {
    const d = TABLES.dex[mon.id];
    if (!d) return { hp: 300, atk: 200, def: 200, spa: 200, spd: 200, spe: 200 };
    const lv = Math.min(100, Math.max(1, mon.level || 100));
    const rawRank = Math.min(5, Math.max(0, Math.floor(mon.rank || 0)));
    const effRank = (mon.eliteCap > 0 && rawRank > mon.eliteCap)
      ? mon.eliteCap + (rawRank - mon.eliteCap) * ELITE_OVER
      : rawRank;
    // Collection bonus for owned shiny Pokémon, or sb/100 for FriendLend shiny copies & foes (ELITE.CHROMA.STAT=0.15, TOWER.SHINY.STAT=15).
    // SPECIALS.noShiny (90125, 90225) can never receive shiny bonuses.
    const bonus = resolveShinyBonus(mon);
    const godStat = computeGodStat(mon);
    const ia = (1 + bonus) * (1 + godStat) * (mon.statMult || 1) * Math.pow(settings.UNDERGROUND?.RANK_STAT ?? 1.15, effRank);
    const b = d.b;
    const hpBase = Math.floor((Math.floor(2 * b[0] * lv / 100) + lv + 10) * ia);
    const hpScale = Math.min(2.5, 1 + 1.5 * lv / 100);
    // Mode-specific callers supply the full HP multiplier (ordinary zones use 1).
    const maxHp = Math.floor(hpBase * hpScale * (mon.hpMult ?? settings.combat?.HP_BOOST ?? 1.1));
    const taste = mon.taste;
    if (!taste && !mon.tastePct) {
      return {
        hp: maxHp,
        atk: Math.floor((Math.floor(2 * b[1] * lv / 100) + 5) * ia),
        def: Math.floor((Math.floor(2 * b[2] * lv / 100) + 5) * ia),
        spa: Math.floor((Math.floor(2 * b[3] * lv / 100) + 5) * ia),
        spd: Math.floor((Math.floor(2 * b[4] * lv / 100) + 5) * ia),
        spe: Math.floor((Math.floor(2 * b[5] * lv / 100) + 5) * ia)
      };
    }
    const tp = mon.tastePct;
    const ts = mon.tasteStat;
    const tAtk = taste ? tasteMult(taste, "atk") : (tp && ts === "atk" ? 1 + tp : 1);
    const tDef = taste ? tasteMult(taste, "def") : (tp && ts === "def" ? 1 + tp : 1);
    const tSpa = taste ? tasteMult(taste, "spa") : (tp && ts === "spa" ? 1 + tp : 1);
    const tSpd = taste ? tasteMult(taste, "spd") : (tp && ts === "spd" ? 1 + tp : 1);
    const tSpe = taste ? tasteMult(taste, "spe") : (tp && ts === "spe" ? 1 + tp : 1);
    return {
      hp: maxHp,
      atk: Math.floor((Math.floor(2 * b[1] * lv / 100) + 5) * ia * tAtk),
      def: Math.floor((Math.floor(2 * b[2] * lv / 100) + 5) * ia * tDef),
      spa: Math.floor((Math.floor(2 * b[3] * lv / 100) + 5) * ia * tSpa),
      spd: Math.floor((Math.floor(2 * b[4] * lv / 100) + 5) * ia * tSpd),
      spe: Math.floor((Math.floor(2 * b[5] * lv / 100) + 5) * ia * tSpe)
    };
  }

  function statDebuff(mon, stat) {
    const f = mon.status && STAT_DEBUFF[mon.status];
    return f && f[0] === stat ? f[1] : 1;
  }

  // Exact v0.6.422 POWER_HP / POWER_IF dynamic power multipliers (app.6dc1e3bcd9.js)
  function unitHpRatio(u) {
    const maxHp = Math.max(1, u && u.st ? u.st.hp : 1);
    const curHp = u && u.hp != null ? u.hp : maxHp;
    return Math.min(1, Math.max(0, curHp / maxHp));
  }
  function powerHpMult(mv, att, tgt) {
    const spec = POWER_HP[mv.key];
    const baseP = mv.p || 1;
    if (spec.low) {
      const k = Math.floor(48 * unitHpRatio(att));
      const rows = spec.low;
      for (let i = 0; i < rows.length; i++) {
        if (k <= rows[i][0]) return rows[i][1] / baseP;
      }
      return rows[rows.length - 1][1] / baseP;
    }
    return Math.max(1 / baseP, unitHpRatio(spec.foe ? tgt : att));
  }
  function powerMult(mv, att, tgt) {
    const dp = mv.dynP;
    if (!dp) return 1;
    if (dp === 1) return powerHpMult(mv, att, tgt);
    const spec = POWER_IF[mv.key];
    if (!spec) return 1;
    let triggered = false;
    if (spec.foe) {
      triggered = Boolean(tgt && tgt.status && spec.foe.indexOf(tgt.status) >= 0);
    } else if (spec.self) {
      triggered = Boolean(att && att.status && spec.self.indexOf(att.status) >= 0);
    } else {
      const maxHp = Math.max(1, tgt && tgt.st ? tgt.st.hp : 1);
      const curHp = tgt && tgt.hp != null ? tgt.hp : maxHp;
      triggered = curHp * 2 <= maxHp;
    }
    if (!triggered) return 1;
    return spec.fullAtk ? 2 / statDebuff(att, "atk") : 2;
  }
  function aiPowerMult(mv, att, tgt) {
    if (!mv.dynP) return 1;
    if (mv.dynP === 2 && POWER_IF[mv.key]?.cure) return 1;
    return powerMult(mv, att, tgt);
  }
  function staticPowerMult(mv) {
    if (mv && mv.dynP === 1) {
      const spec = POWER_HP[mv.key];
      if (spec && !spec.low) return POWER_HP_MEAN;
    }
    return 1;
  }
  function applyCureOnHit(mv, dealt, tgt) {
    if (!mv || mv.dynP !== 2 || dealt <= 0 || !tgt || tgt.hp <= 0 || !tgt.status) return false;
    const spec = POWER_IF[mv.key];
    if (!spec || !spec.cure || spec.foe.indexOf(tgt.status) < 0) return false;
    const cured = tgt.status;
    tgt.status = null;
    tgt.sleep = 0;
    tgt.lost = 0;
    tgt.bit = 0;
    tgt.stCap = null;
    if (tgt.isBoss && cured !== "paralysis") {
      tgt.lockCd = 3;
      if ("dotByAlly" in tgt) tgt.dotByAlly = -1;
    }
    return true;
  }

  function canGetStatus(target, status) {
    if (status === "confusion") return !target.confused;
    if (target.status) return false;
    const mask = target.typeMask;
    if (mask !== undefined) {
      if (status === "burn" && (mask & TBIT_FIRE)) return false;
      if (status === "poison" && (mask & TBIT_POISON_STEEL)) return false;
      if (status === "freeze" && (mask & TBIT_ICE)) return false;
      if (status === "paralysis" && (mask & TBIT_ELECTRIC)) return false;
    } else {
      const ts = target.types;
      if (status === "burn" && ts.indexOf("fire") >= 0) return false;
      if (status === "poison" && (ts.indexOf("poison") >= 0 || ts.indexOf("steel") >= 0)) return false;
      if (status === "freeze" && ts.indexOf("ice") >= 0) return false;
      if (status === "paralysis" && ts.indexOf("electric") >= 0) return false;
    }
    if ((status === "sleep" || status === "freeze") && target.lockCd > 0) return false;
    return true;
  }

  const MOVE_POOL_CACHE = new Map();
  function buildMovePool(monId, level, weather, isNight, banList, weatherDamage) {
    const hasBan = Array.isArray(banList) && banList.length > 0;
    const effWd = weatherDamage || (weather && typeof weather === "object" ? weather.weatherDamage : null) || null;
    let cacheKey = null;
    if (!hasBan) {
      let wdKey = "";
      if (effWd && typeof effWd === "object") {
        const ks = Object.keys(effWd);
        for (let i = 0; i < ks.length; i++) wdKey += (i ? "," : "") + ks[i] + ":" + effWd[ks[i]];
      }
      const wName = typeof weather === "string" ? weather : (weather && weather.weather ? weather.weather : "");
      cacheKey = `${monId}|${level}|${wName}|${wdKey}|${isNight ? 1 : 0}`;
      const hit = MOVE_POOL_CACHE.get(cacheKey);
      if (hit) return hit;
    }
    const d = TABLES.dex[monId];
    const dmg = [];
    const sts = [];
    if (!d) return { dmg, sts, hasDynP: false };
    const ts = d.t;
    let learn = d.m;
    if (hasBan) {
      const banSet = new Set(banList);
      const filtered = [];
      let hasDamaging = false;
      for (let i = 0; i < d.m.length; i++) {
        const pair = d.m[i];
        if (banSet.has(pair[1])) continue;
        filtered.push(pair);
        if (!hasDamaging && pair[0] <= level) {
          const mv = TABLES.moves[pair[1]];
          if (mv && mv.p > 0) hasDamaging = true;
        }
      }
      if (hasDamaging) learn = filtered;
    }
    let hasDynP = false;
    for (let i = 0; i < learn.length; i++) {
      const pair = learn[i];
      if (pair[0] > level) continue;
      const mk = pair[1];
      const mv = TABLES.moves[mk];
      if (!mv) continue;
      if (mv.p > 0) {
        if (mv.bl) continue;
        const isStab = ts.indexOf(mv.t) >= 0;
        const stArr = mv.st || null;
        const dynP = POWER_HP[mk] ? 1 : (POWER_IF[mk] ? 2 : 0);
        if (dynP) hasDynP = true;
        dmg.push({
          key: mk, t: mv.t, ti: TYPE_ID[mv.t] !== undefined ? TYPE_ID[mv.t] : -1, c: mv.c, isPhys: mv.c === "p",
          p: mv.p, a: mv.a,
          mp: mv.mp !== undefined ? mv.mp : mv.p,
          mh: mv.mh !== undefined ? mv.mh : null,
          bp: mv.bp || mv.p,
          st: stArr,
          stCode: stArr ? (STATUS_CODE_MAP[stArr[0]] || 0) : 0,
          stChance: stArr ? stArr[1] : 0,
          dr: mv.dr || 0,
          dynP,
          stabEnv: (isStab ? 1.5 : 1) * envMult(weather, isNight, mv.t, effWd),
          isStab,
          typeless: false
        });
      } else if (mv.st) {
        sts.push({
          key: mk, t: mv.t, ti: TYPE_ID[mv.t] !== undefined ? TYPE_ID[mv.t] : -1,
          status: mv.st[0], stCode: STATUS_CODE_MAP[mv.st[0]] || 0, chance: mv.st[1]
        });
      }
    }
    const out = { dmg, sts, hasDynP };
    if (cacheKey) MOVE_POOL_CACHE.set(cacheKey, out);
    return out;
  }

  // Live v0.6.40 Ditto (#132) Transform: against non-Ditto targets, copies target species stats/types/moves at Ditto's own level/rank/shiny/taste
  function resolveAttacker(att, tgt) {
    if (!att || att.id !== 132 || !tgt || !tgt.id || tgt.id === 132 || !TABLES.dex[tgt.id]) return att;
    let cache = att._dittoCache;
    if (!cache) {
      cache = new Map();
      att._dittoCache = cache;
    }
    const tid = tgt.id;
    let entry = cache.get(tid);
    if (!entry) {
      const lv = Math.min(100, Math.max(1, att.level || 100));
      entry = {
        types: TABLES.dex[tid].t,
        st: computeStats({
          id: tid,
          level: lv,
          rank: att.rank || 0,
          eliteCap: att.eliteCap || 0,
          shiny: Boolean(att.shiny),
          shinyBonus: resolveShinyBonus(att),
          hpMult: att.hpMult || 1,
          statMult: att.statMult || 1,
          taste: att.taste || null,
          tastePct: att.tastePct || 0,
          tasteStat: att.tasteStat || null
        }),
        pool: buildMovePool(tid, lv, att.weather || null, Boolean(att.isNight), att.ban || null, att.weatherDamage || null)
      };
      cache.set(tid, entry);
    }
    return {
      id: tid,
      level: att.level,
      types: entry.types,
      st: entry.st,
      pool: entry.pool,
      hp: att.hp,
      status: att.status || null
    };
  }

  function moveHitPowers(mv, rand) {
    if (mv.mh == null) return null;
    if (Array.isArray(mv.mh)) return mv.mh;
    let hits = mv.mh;
    if (mv.mh === "2-5") {
      hits = 2;
      let r = rand();
      for (let i = 0; i < MULTI_HIT_ODDS.length && (r -= MULTI_HIT_ODDS[i]) > 0; i++) hits = i + 3;
    }
    const arr = new Array(hits);
    for (let i = 0; i < hits; i++) arr[i] = mv.bp;
    return arr;
  }

  function calcHit(att, tgt, mv, power, eff, crit, roll) {
    const effAtt = (att && att.id === 132 && tgt && tgt.id && tgt.id !== 132 && !mv.typeless)
      ? resolveAttacker(att, tgt)
      : att;
    const isP = mv.c === "p";
    const atk = isP
      ? effAtt.st.atk * (effAtt.status === "burn" ? 0.75 : 1)
      : effAtt.st.spa * (effAtt.status === "poison" ? 0.75 : 1);
    const def = Math.max(1, isP
      ? tgt.st.def * (tgt.status === "sleep" ? 0.75 : 1)
      : tgt.st.spd * (tgt.status === "freeze" ? 0.75 : 1));
    const stab = mv.typeless ? 1 : mv.stabEnv;
    const effPower = mv.dynP ? power * powerMult(mv, effAtt, tgt) : power;
    const base = (2 * effAtt.level / 5 + 2) * effPower * atk / def / 50 + 2;
    const lvGap = lvGapFast(effAtt.level, tgt.level);
    return Math.max(1, Math.floor(base * stab * eff * lvGap * (crit ? 1.5 : 1) * roll));
  }

  function bestMoveSingle(att, tgt) {
    const effAtt = att.id === 132 ? resolveAttacker(att, tgt) : att;
    const dmg = effAtt.pool.dmg;
    const defTypes = tgt.types;
    const aAtk = effAtt.st.atk * (effAtt.status === "burn" ? 0.75 : 1);
    const aSpa = effAtt.st.spa * (effAtt.status === "poison" ? 0.75 : 1);
    const tDef = Math.max(1, tgt.st.def * (tgt.status === "sleep" ? 0.75 : 1));
    const tSpd = Math.max(1, tgt.st.spd * (tgt.status === "freeze" ? 0.75 : 1));
    const pRatio = aAtk / tDef;
    const sRatio = aSpa / tSpd;
    const lvTerm = 2 * effAtt.level / 5 + 2;
    let t0, t1, useFast;
    if (tgt.t0 !== undefined) {
      t0 = tgt.t0;
      t1 = tgt.t1;
      useFast = t0 >= 0;
    } else {
      const dLen = defTypes.length;
      t0 = dLen > 0 ? TYPE_ID[defTypes[0]] : -1;
      t1 = dLen === 2 ? TYPE_ID[defTypes[1]] : -1;
      useFast = dLen > 0 && dLen <= 2 && t0 !== undefined && (dLen === 1 || t1 !== undefined);
    }
    let best = null, bestScore = 0;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const eff = (useFast && mv.ti >= 0)
        ? (t1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + t0] * TYPE_MAT[mv.ti * TYPE_COUNT + t1] : TYPE_MAT[mv.ti * TYPE_COUNT + t0])
        : typeEff(mv.t, defTypes);
      if (eff === 0) continue;
      const pm = mv.dynP ? aiPowerMult(mv, effAtt, tgt) : 1;
      const sc = (lvTerm * mv.p * pm * (mv.c === "p" ? pRatio : sRatio) / 50 + 2) * (mv.a / 100) * mv.stabEnv * eff;
      if (sc > bestScore) { bestScore = sc; best = mv; }
    }
    return best || STRUGGLE;
  }

  function bestMoveMulti(att, tgts) {
    if (tgts.length === 1) return bestMoveSingle(att, tgts[0]);
    const dmg = att.pool.dmg;
    const aAtk = att.st.atk * statDebuff(att, "atk");
    const aSpa = att.st.spa * statDebuff(att, "spa");
    const lvTerm = 2 * att.level / 5 + 2;
    let best = null, bestScore = 0;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const isP = mv.c === "p";
      const mult = (mv.a / 100) * mv.stabEnv;
      let sc = 0;
      for (let j = 0; j < tgts.length; j++) {
        const t = tgts[j];
        const eff = typeEff(mv.t, t.types);
        if (eff === 0) continue;
        const dStat = Math.max(1, isP ? t.st.def * statDebuff(t, "def") : t.st.spd * statDebuff(t, "spd"));
        const pm = mv.dynP ? aiPowerMult(mv, att, t) : 1;
        sc += (lvTerm * mv.p * pm * (isP ? aAtk : aSpa) / dStat / 50 + 2) * mult * eff;
      }
      if (sc > bestScore) { bestScore = sc; best = mv; }
    }
    return best || STRUGGLE;
  }

  function lethalMove(att, tgt, dmgScale) {
    const effAtt = att.id === 132 ? resolveAttacker(att, tgt) : att;
    const dmg = effAtt.pool.dmg;
    const defTypes = tgt.types;
    const aAtk = effAtt.st.atk * (effAtt.status === "burn" ? 0.75 : 1);
    const aSpa = effAtt.st.spa * (effAtt.status === "poison" ? 0.75 : 1);
    const tDef = Math.max(1, tgt.st.def * (tgt.status === "sleep" ? 0.75 : 1));
    const tSpd = Math.max(1, tgt.st.spd * (tgt.status === "freeze" ? 0.75 : 1));
    const lvTerm = 2 * effAtt.level / 5 + 2;
    const lvGap = lvGapFast(effAtt.level, tgt.level);
    const tgtHp = tgt.hp;
    let t0, t1, useFast;
    if (tgt.t0 !== undefined) {
      t0 = tgt.t0;
      t1 = tgt.t1;
      useFast = t0 >= 0;
    } else {
      const dLen = defTypes.length;
      t0 = dLen > 0 ? TYPE_ID[defTypes[0]] : -1;
      t1 = dLen === 2 ? TYPE_ID[defTypes[1]] : -1;
      useFast = dLen > 0 && dLen <= 2 && t0 !== undefined && (dLen === 1 || t1 !== undefined);
    }
    let picked = null;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const eff = (useFast && mv.ti >= 0)
        ? (t1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + t0] * TYPE_MAT[mv.ti * TYPE_COUNT + t1] : TYPE_MAT[mv.ti * TYPE_COUNT + t0])
        : typeEff(mv.t, defTypes);
      if (eff === 0) continue;
      const isP = mv.c === "p";
      const pm = mv.dynP ? powerMult(mv, effAtt, tgt) : 1;
      const base = lvTerm * mv.mp * pm * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
      const stab = mv.typeless ? 1 : mv.stabEnv;
      const minDmg = Math.max(1, Math.floor(base * stab * eff * lvGap * 0.85));
      const scaled = dmgScale === 1 ? minDmg : Math.max(1, Math.round(minDmg * dmgScale));
      if (scaled >= tgtHp) {
        if (!picked || mv.a > picked.a || (mv.a === picked.a && mv.p > picked.p)) picked = mv;
      }
    }
    return picked;
  }

  // Live v0.6.40 wr(c, w) fallback when fixedCounter is immune/null or in MegaChapters (!c.zone)
  function fallbackRiposteMove(att, tgt) {
    const effAtt = resolveAttacker(att, tgt);
    const dmg = effAtt.pool.dmg;
    const defTypes = tgt.types;
    const best = bestMoveSingle(effAtt, tgt);
    const nonStab = [];
    const anyC = [];
    const seen = new Set();
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      if (seen.has(mv.key)) continue;
      seen.add(mv.key);
      if (mv.key === best.key || typeEff(mv.t, defTypes) === 0) continue;
      anyC.push(mv);
      if (!mv.isStab) nonStab.push(mv);
    }
    const pool = nonStab.length ? nonStab : anyC;
    pool.sort((a, b) => a.p - b.p);
    return pool[0] || best;
  }

  function medianStabMove(att, tgt) {
    const effAtt = resolveAttacker(att, tgt);
    const dmg = effAtt.pool.dmg;
    const defTypes = tgt.types;
    const stabCands = [];
    const seen = new Set();
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      if (seen.has(mv.key)) continue;
      seen.add(mv.key);
      if (mv.isStab && typeEff(mv.t, defTypes) !== 0) stabCands.push(mv);
    }
    if (stabCands.length) {
      stabCands.sort((a, b) => a.p - b.p);
      return stabCands[(stabCands.length - 1) >> 1];
    }
    return fallbackRiposteMove(effAtt, tgt);
  }

  function resolveCounterMove(boss, tgt, fixedCounter, isMch) {
    if (isMch) return fallbackRiposteMove(boss, tgt);
    if (fixedCounter) {
      const canHit = fixedCounter.typeless || typeEff(fixedCounter.t, tgt.types) > 0;
      return canHit ? fixedCounter : fallbackRiposteMove(boss, tgt);
    }
    return medianStabMove(boss, tgt);
  }

  function pickStatusMove(att, tgt) {
    const sts = att.pool.sts;
    const defTypes = tgt.types;
    let picked = null;
    for (let i = 0; i < sts.length; i++) {
      const mv = sts[i];
      if (canGetStatus(tgt, mv.status) && typeEff(mv.t, defTypes) !== 0) picked = mv;
    }
    return picked;
  }

  function wrapFixedMove(mk, bossTypes, weather, isNight, weatherDamage) {
    const mv = mk && TABLES.moves[mk];
    if (!mv) return null;
    const dynP = POWER_HP[mk] ? 1 : (POWER_IF[mk] ? 2 : 0);
    return {
      key: mk, t: mv.t, ti: TYPE_ID[mv.t] !== undefined ? TYPE_ID[mv.t] : -1, c: mv.c, p: mv.p, a: mv.a,
      mp: mv.mp !== undefined ? mv.mp : mv.p,
      mh: mv.mh !== undefined ? mv.mh : null,
      bp: mv.bp || mv.p,
      st: mv.st || null,
      dr: mv.dr || 0,
      dynP,
      stabEnv: (bossTypes.indexOf(mv.t) >= 0 ? 1.5 : 1) * envMult(weather, isNight, mv.t, weatherDamage),
      isStab: bossTypes.indexOf(mv.t) >= 0
    };
  }

  function resolveBossTierParams(bossId, eliteTier, opts) {
    const raw = Number(eliteTier) || 0;
    const isChroma = raw >= 6 || Boolean(opts && opts.chroma);
    const rankTier = isChroma ? 5 : Math.min(5, Math.max(0, raw));
    const effectiveTier = isChroma ? 6 : rankTier;
    const z = TABLES.zones[bossId] || { counter: null, burst: null, weather: null, when: null, knobs: {} };
    const kn = z.knobs[effectiveTier] || z.knobs[rankTier] || {
      hp: rankTier ? ELITE_BASE.hp : 3, power: rankTier ? ELITE_BASE.power : 0.5
    };
    const enemyShinyBonus = isChroma
      ? (settings.ELITE?.CHROMA?.STAT ?? ELITE_CHROMA_STAT)
      : (settings.combat?.SHINY_STAT_BONUS ?? settings.SHINY_STAT_BONUS ?? 0.1);
    const defaultMchShiny = Boolean(z.mch && rankTier === 0 && Number(bossId) === 74481);
    const bossShiny = isChroma || (opts && opts.bossShiny !== undefined ? Boolean(opts.bossShiny) : defaultMchShiny);
    return { isChroma, bossShiny, rankTier, effectiveTier, z, kn, enemyShinyBonus };
  }

  function simulateBossSquad(bossId, eliteTier, squadSpecs, runs, opts) {
    if (+bossId === 49300) bossId = 493;
    const nRuns = Math.max(1, runs || 100);
    const { isChroma, bossShiny, rankTier, effectiveTier, z, kn, enemyShinyBonus } = resolveBossTierParams(bossId, eliteTier, opts);
    const validSquad = (squadSpecs || []).filter(sp => sp && TABLES.dex[sp.id]);
    if (!TABLES.dex[bossId] || !validSquad.length || (z.wb && validSquad.some(sp => isArceusId(sp.id)))) {
      return { winRate: 0, exactWinRate: 0, wins: 0, avgTurns: 0, avgKOs: 0, avgBossHpLeft: 1, avgHpPct: 0, dmgShares: [], dmgPcts: [], bossHp: 0, chroma: isChroma, bossShiny, runs: nRuns, valid: false };
    }

    const isMch = Boolean(z.mch);
    const hpBoost = isMch ? (settings.combat?.HP_BOOST ?? 1.1) : 1;
    const aura = rankTier ? 1 : validSquad.reduce((sum, mon) => sum + (mon.shiny ? 1 :
      Math.max(1, Math.min(100, mon.level || 100) / 100 * (settings.UNDERGROUND?.RANK_STAT ?? 1.15) ** (mon.rank || 0))), 0) / validSquad.length;
    const bossPower = kn.power * aura ** 2;
    const normalTurnScale = bossPower * (isMch ? (settings.combat?.ENEMY_DAMAGE?.wild ?? 0.85) : 1);
    const bossHpMult = 4.5 * kn.hp * aura * hpBoost;
    const weather = z.weather;
    const weatherDamage = z.weatherDamage || null;
    const isNight = zoneNightHere(z);
    const hurtDiv = ELITE_HURT[rankTier] || 60;
    const resistBase = ELITE_RESIST[rankTier] || 1;

    const bossTypes = TABLES.dex[bossId].t;
    const bossPool = buildMovePool(bossId, 100, weather, isNight, null, weatherDamage);
    const bossStats = computeStats({ id: bossId, level: 100, rank: rankTier, foe: true, chroma: isChroma, shiny: bossShiny, shinyBonus: enemyShinyBonus, hpMult: bossHpMult });
    const fixedBurst = wrapFixedMove(z.burst, bossTypes, weather, isNight, weatherDamage);
    const fixedCounter = wrapFixedMove(z.counter, bossTypes, weather, isNight, weatherDamage);

    const allyTemplates = validSquad.map((sp, i) => {
      const lv = Math.min(100, Math.max(1, sp.level || 100));
      const effShinyBonus = resolveShinyBonus(sp);
      const godStat = computeGodStat(sp);
      return {
        uid: i,
        id: sp.id,
        level: lv,
        rank: sp.rank || 0,
        eliteCap: rankTier,
        shiny: Boolean(sp.shiny),
        shinyBonus: effShinyBonus,
        godStat,
        hpMult: hpBoost,
        taste: sp.taste || null,
        tastePct: sp.tastePct || 0,
        tasteStat: sp.tasteStat || null,
        weather,
        weatherDamage,
        isNight,
        ban: sp.ban || null,
        types: TABLES.dex[sp.id].t,
        st: computeStats({ id: sp.id, level: lv, rank: sp.rank || 0, eliteCap: rankTier, shiny: Boolean(sp.shiny), shinyBonus: effShinyBonus, godStat, hpMult: hpBoost, taste: sp.taste || null, tastePct: sp.tastePct || 0, tasteStat: sp.tasteStat || null }),
        pool: buildMovePool(sp.id, lv, weather, isNight, sp.ban, weatherDamage)
      };
    });

    // Pure intra-call move/lethal memoization (exact bit-for-bit match with uncached calls)
    const allyCount = allyTemplates.length;
    const allyBestCache = new Array(allyCount);
    const bossBestCache = new Array(allyCount);
    const bossCounterFixed = new Array(allyCount);
    const bossCounterCache = new Array(allyCount);
    const maxLethalVsBoss = new Int32Array(allyCount);
    const maxLethalVsAlly = new Int32Array(allyCount);
    const bossDefMin = Math.max(1, bossStats.def * 0.75);
    const bossSpdMin = Math.max(1, bossStats.spd * 0.75);
    const bossLvTerm = 2 * 100 / 5 + 2;
    const dynUpper = (mv) => {
      if (!mv.dynP) return 1;
      if (mv.dynP === 1) return POWER_HP[mv.key]?.low ? (200 / Math.max(1, mv.p)) : 1;
      return POWER_IF[mv.key]?.fullAtk ? (2 / 0.75) : 2;
    };
    for (let i = 0; i < allyCount; i++) {
      allyBestCache[i] = new Array(9);
      bossBestCache[i] = new Array(9);
      bossCounterCache[i] = new Array(9);
      const a = allyTemplates[i];
      if (!isMch && fixedCounter) {
        const canHit = fixedCounter.typeless || typeEff(fixedCounter.t, a.types) > 0;
        bossCounterFixed[i] = canHit ? fixedCounter : null;
      } else {
        bossCounterFixed[i] = null;
      }
      if (a.id === 132) {
        maxLethalVsBoss[i] = 2147483647;
      } else {
        const lvTerm = 2 * a.level / 5 + 2;
        const lvGap = a.level === 100 ? 1 : Math.pow(1.06, a.level - 100);
        let maxD = 0;
        const dmg = a.pool.dmg;
        for (let mi = 0; mi < dmg.length; mi++) {
          const mv = dmg[mi];
          const eff = typeEff(mv.t, bossTypes);
          if (eff === 0) continue;
          const isP = mv.c === "p";
          const base = lvTerm * mv.mp * dynUpper(mv) * (isP ? a.st.atk : a.st.spa) / (isP ? bossDefMin : bossSpdMin) / 50 + 2;
          const stab = mv.typeless ? 1 : mv.stabEnv;
          const d = Math.max(1, Math.floor(base * stab * eff * lvGap * 0.85));
          if (d > maxD) maxD = d;
        }
        maxLethalVsBoss[i] = maxD;
      }
      const allyDefMin = Math.max(1, a.st.def * 0.75);
      const allySpdMin = Math.max(1, a.st.spd * 0.75);
      const bossLvGap = 100 === a.level ? 1 : Math.pow(1.06, 100 - a.level);
      let maxBD = 0;
      const bDmg = bossPool.dmg;
      for (let mi = 0; mi < bDmg.length; mi++) {
        const mv = bDmg[mi];
        const eff = typeEff(mv.t, a.types);
        if (eff === 0) continue;
        const isP = mv.c === "p";
        const base = bossLvTerm * mv.mp * dynUpper(mv) * (isP ? bossStats.atk : bossStats.spa) / (isP ? allyDefMin : allySpdMin) / 50 + 2;
        const stab = mv.typeless ? 1 : mv.stabEnv;
        const minDmg = Math.max(1, Math.floor(base * stab * eff * bossLvGap * 0.85));
        const d = normalTurnScale === 1 ? minDmg : Math.max(1, Math.round(minDmg * normalTurnScale));
        if (d > maxBD) maxBD = d;
      }
      maxLethalVsAlly[i] = maxBD;
    }
    const statusKey = (att, tgt) =>
      (att.status === "burn" ? 1 : att.status === "poison" ? 2 : 0) * 3 +
      (tgt.status === "sleep" ? 1 : tgt.status === "freeze" ? 2 : 0);
    const cachedBestAlly = (u, boss) => {
      if (u.id === 132 || u.pool.hasDynP) return bestMoveSingle(u, boss);
      const arr = allyBestCache[u.uid];
      const k = statusKey(u, boss);
      return arr[k] || (arr[k] = bestMoveSingle(u, boss));
    };
    const cachedBestBoss = (boss, t) => {
      if (boss.pool.hasDynP) return bestMoveSingle(boss, t);
      const arr = bossBestCache[t.uid];
      const k = statusKey(boss, t);
      return arr[k] || (arr[k] = bestMoveSingle(boss, t));
    };
    const cachedCounterBoss = (boss, t) => {
      const fixed = bossCounterFixed[t.uid];
      if (fixed) return fixed;
      if (boss.pool.hasDynP) return resolveCounterMove(boss, t, fixedCounter, isMch);
      const arr = bossCounterCache[t.uid];
      const k = statusKey(boss, t);
      return arr[k] || (arr[k] = resolveCounterMove(boss, t, fixedCounter, isMch));
    };

    const seedOffset = opts && Number.isFinite(Number(opts.seedOffset)) ? (Math.floor(Number(opts.seedOffset)) >>> 0) : 0;
    let seed = (bossId * 9301 + effectiveTier * 49297 + nRuns * 233 + seedOffset + validSquad.reduce((a, s) => a + s.id * 17 + (s.rank || 0) * 31, 0)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const critChance = settings.combat?.CRIT_CHANCE ?? 1 / 24;
    const bossT0 = bossTypes.length > 0 ? TYPE_ID[bossTypes[0]] : -1;
    const bossT1 = bossTypes.length === 2 ? TYPE_ID[bossTypes[1]] : -1;
    const bossFastType = bossTypes.length > 0 && bossTypes.length <= 2 && bossT0 !== undefined && (bossTypes.length === 1 || bossT1 !== undefined);
    const allyFastTypes = allyTemplates.map(t => {
      const ts = t.types;
      const t0 = ts.length > 0 ? TYPE_ID[ts[0]] : -1;
      const t1 = ts.length === 2 ? TYPE_ID[ts[1]] : -1;
      return (ts.length > 0 && ts.length <= 2 && t0 !== undefined && (ts.length === 1 || t1 !== undefined))
        ? [t0, t1]
        : null;
    });
    const fastEff = (mv, tgt) => {
      if (mv.typeless) return 1;
      if (mv.ti >= 0) {
        if (tgt.isBoss) {
          if (bossFastType) return bossT1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + bossT0] * TYPE_MAT[mv.ti * TYPE_COUNT + bossT1] : TYPE_MAT[mv.ti * TYPE_COUNT + bossT0];
        } else {
          const ft = allyFastTypes[tgt.uid];
          if (ft) return ft[1] >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + ft[0]] * TYPE_MAT[mv.ti * TYPE_COUNT + ft[1]] : TYPE_MAT[mv.ti * TYPE_COUNT + ft[0]];
        }
      }
      return typeEff(mv.t, tgt.types);
    };

    const allyDmg = new Float64Array(allyCount);
    let allyHpPctSum = 0;

    const resistMult = (tgt, status) => {
      const base = tgt.isBoss ? resistBase : 1;
      if (!RESIST_ON[status]) return base;
      return base * Math.max(0.25, Math.pow(0.6, tgt.sr || 0));
    };
    const clearBossLock = (u) => {
      u.status = null; u.sleep = 0; u.lost = 0; u.stCap = null;
      if (u.isBoss) { u.lockCd = 3; u.dotByAlly = -1; }
    };
    const inflict = (tgt, status, srcAllyIdx = -1) => {
      const st = status === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : status;
      if (!canGetStatus(tgt, st)) return false;
      if (st === "confusion") {
        tgt.confused = 2 + Math.floor(rand() * 4);
        return true;
      }
      tgt.status = st; tgt.bit = 0; tgt.lost = 0; tgt.stCap = null;
      if (tgt.isBoss) {
        tgt.dotByAlly = (st === "burn" || st === "poison") && srcAllyIdx >= 0 ? srcAllyIdx : -1;
      }
      if (st === "sleep") tgt.sleep = 1 + Math.floor(rand() * 3);
      if (RESIST_ON[st]) {
        tgt.sr = (tgt.sr || 0) + 1;
        if (tgt.isBoss && FADE[st]) {
          const arr = FADE[st];
          tgt.stCap = arr[Math.min(tgt.sr, arr.length) - 1];
          if (st === "sleep") tgt.sleep = 1 + Math.floor(rand() * tgt.stCap);
        }
      }
      return true;
    };

    const doAttack = (att, tgt, forcedMv, dmgScale, applySecondary) => {
      const mv = forcedMv || bestMoveSingle(att, tgt);
      if (mv.p <= 0) return 0;
      if (att.missedPrev) att.missedPrev = false;
      else if (rand() * 100 > mv.a) { att.missedPrev = true; return 0; }
      const eff = fastEff(mv, tgt);
      if (eff === 0) return 0;
      const hpArr = mv.typeless ? null : moveHitPowers(mv, rand);
      let dmg = 0;
      if (hpArr) {
        let rem = tgt.hp;
        for (let i = 0; i < hpArr.length && rem > 0; i++) {
          let hd = calcHit(att, tgt, mv, hpArr[i], eff, rand() < critChance, 0.85 + rand() * 0.15);
          if (dmgScale !== 1) hd = Math.max(1, Math.round(hd * dmgScale));
          dmg += hd; rem -= hd;
        }
      } else {
        dmg = calcHit(att, tgt, mv, mv.p, eff, rand() < critChance, 0.85 + rand() * 0.15);
        if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
      }
      const dealt = Math.min(tgt.hp, dmg);
      tgt.hp -= dealt;
      if (tgt.isBoss && !att.isBoss && dealt > 0) allyDmg[att.uid] += dealt;
      if (mv.dr && dealt > 0 && att.hp > 0) att.hp = Math.min(att.st.hp, att.hp + Math.max(1, Math.ceil(att.st.hp * mv.dr)));
      if (dealt > 0 && tgt.hp > 0) {
        applyCureOnHit(mv, dealt, tgt);
        if (applySecondary) {
          if (tgt.status === "freeze" && mv.t === "fire") clearBossLock(tgt);
          if (mv.st) {
            const stKey = mv.st[0] === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : mv.st[0];
            if (rand() * 100 < mv.st[1] * resistMult(tgt, stKey)) inflict(tgt, stKey, !att.isBoss ? att.uid : -1);
          }
        }
      }
      return dealt;
    };

    const preTurnStatus = (u) => {
      if (u.status === "sleep" || u.status === "freeze") {
        if (u.isBoss) {
          const cap = Math.min(2, u.stCap || 2);
          if (u.lost < cap && (u.status === "sleep" ? u.lost < u.sleep : rand() >= 0.2)) { u.lost++; return true; }
          clearBossLock(u);
        } else if (u.status === "sleep") {
          if (u.sleep > 0) { u.sleep--; return true; }
          u.status = null;
        } else {
          if (rand() >= 0.2) return true;
          u.status = null;
        }
      } else if (u.status === "paralysis") {
        u.bit++;
        if (rand() < 0.25) return true;
      }
      if (u.confused) {
        if (--u.confused <= 0) {
          u.confused = 0;
        } else if (rand() < 0.33) {
          const selfDmg = Math.max(1, Math.floor((2 * u.level / 5 + 2) * 40 * u.st.atk / Math.max(1, u.st.def) / 50 + 2));
          u.hp = Math.max(0, u.hp - selfDmg);
          return true;
        }
      }
      return false;
    };

    const postTurnStatus = (u) => {
      if (u.hp <= 0) return;
      if (u.status === "paralysis") {
        const cap = u.stCap || 3;
        if (u.bit >= cap) { u.status = null; u.bit = 0; u.stCap = null; }
      } else if (u.status === "burn" || u.status === "poison") {
        const dmg = Math.max(1, Math.floor(u.st.hp / (u.isBoss ? hurtDiv : 8)));
        const dotDealt = Math.min(u.hp, dmg);
        u.hp = Math.max(0, u.hp - dmg);
        if (u.isBoss && u.dotByAlly >= 0 && u.dotByAlly < allyCount) {
          allyDmg[u.dotByAlly] += dotDealt;
        }
        u.bit++;
        const maxT = u.isBoss ? 4 : 5;
        if (u.bit >= maxT && u.hp > 0) {
          u.status = null; u.bit = 0;
          if (u.isBoss) u.dotByAlly = -1;
        }
      }
    };

    const boss = {
      id: bossId, level: 100, rank: rankTier, foe: true, chroma: isChroma, shiny: bossShiny, hpMult: bossHpMult, weather, weatherDamage, isNight,
      types: bossTypes, st: bossStats, pool: bossPool, hp: bossStats.hp,
      isBoss: true, rage: 0, rageMax: 8, status: null, confused: 0, sleep: 0, lost: 0, bit: 0, lockCd: 0, stCap: null, sr: 0, missedPrev: false, dotByAlly: -1
    };
    const allies = allyTemplates.map(t => ({
      uid: t.uid, id: t.id, level: t.level, rank: t.rank, eliteCap: t.eliteCap, shiny: t.shiny, shinyBonus: t.shinyBonus, godStat: t.godStat,
      hpMult: t.hpMult, taste: t.taste, tastePct: t.tastePct, tasteStat: t.tasteStat, weather: t.weather, weatherDamage: t.weatherDamage, isNight: t.isNight, ban: t.ban,
      types: t.types, st: t.st, pool: t.pool, hp: t.st.hp,
      isBoss: false, status: null, confused: 0, sleep: 0, lost: 0, bit: 0, lockCd: 0, stCap: null, sr: 0, missedPrev: false
    }));
    const queuePool = new Array(allyCount + 1);
    for (let i = 0; i <= allyCount; i++) queuePool[i] = { u: null, side: 0, spe: 0 };
    const queue = [];
    const curAlive = [];
    const cmpQueue = (a, b) => (b.spe - a.spe) || (rand() - 0.5);

    let wins = 0, sumTurns = 0, sumKOs = 0, bossHpLeftSum = 0;

    for (let r = 0; r < nRuns; r++) {
      boss.hp = bossStats.hp;
      boss.rage = 0; boss.status = null; boss.confused = 0; boss.sleep = 0; boss.lost = 0; boss.bit = 0; boss.lockCd = 0; boss.stCap = null; boss.sr = 0; boss.missedPrev = false; boss.dotByAlly = -1;
      for (let i = 0; i < allyCount; i++) {
        const a = allies[i];
        a.hp = a.st.hp;
        a.status = null; a.confused = 0; a.sleep = 0; a.lost = 0; a.bit = 0; a.lockCd = 0; a.stCap = null; a.sr = 0; a.missedPrev = false;
      }

      let turn = 0;
      while (boss.hp > 0 && turn < 200) {
        queue.length = 0;
        let qLen = 0;
        for (let i = 0; i < allyCount; i++) {
          const a = allies[i];
          if (a.hp > 0) {
            const slot = queuePool[qLen];
            slot.u = a; slot.side = 1; slot.spe = a.st.spe * (a.status === "paralysis" ? 0.25 : 1);
            queue[qLen++] = slot;
          }
        }
        if (!qLen) break;
        turn++;
        if (boss.lockCd > 0) boss.lockCd--;

        const bSlot = queuePool[qLen];
        bSlot.u = boss; bSlot.side = 0; bSlot.spe = boss.st.spe * (boss.status === "paralysis" ? 0.25 : 1);
        queue[qLen++] = bSlot;
        queue.sort(cmpQueue);

        for (let qi = 0; qi < qLen; qi++) {
          if (boss.hp <= 0) break;
          const item = queue[qi];
          const u = item.u;
          if (u.hp <= 0) continue;
          const skip = preTurnStatus(u);
          if (!skip) {
            if (item.side === 1) {
              const leth = boss.hp > maxLethalVsBoss[u.uid] ? null : lethalMove(u, boss, 1);
              const stMv = !leth && u.pool.sts.length ? pickStatusMove(u, boss) : null;
              let dealt = 0;
              if (stMv && rand() < 0.30) {
                if (rand() * 100 < stMv.chance * resistMult(boss, stMv.status)) inflict(boss, stMv.status, u.uid);
              } else {
                dealt = doAttack(u, boss, leth || cachedBestAlly(u, boss), 1, true);
              }
              postTurnStatus(u);
              if (dealt > 0 && boss.hp > 0 && boss.status !== "sleep" && boss.status !== "freeze") {
                if (!(boss.status === "paralysis" && rand() < 0.20)) {
                  // v0.6.354 / v0.6.40 Boss Rage fix: divides TEAM_SIZE (6) by living team members, not fainted.
                  curAlive.length = 0;
                  for (let i = 0; i < allyCount; i++) if (allies[i].hp > 0) curAlive.push(allies[i]);
                  const livingCount = Math.max(1, Math.min(6, curAlive.length));
                  boss.rage = Math.min(boss.rageMax, boss.rage + 6 / livingCount);
                  if (curAlive.length) {
                    if (boss.rage >= boss.rageMax - 1e-9) {
                      boss.rage = 0;
                      const multiMv = fixedBurst ? null : bestMoveMulti(boss, curAlive);
                      for (let i = 0; i < curAlive.length; i++) {
                        const t = curAlive[i];
                        const useFixed = fixedBurst && (fixedBurst.typeless || fastEff(fixedBurst, t) > 0);
                        const burstMv = useFixed ? fixedBurst : (fixedBurst ? cachedBestBoss(boss, t) : multiMv);
                        doAttack(boss, t, burstMv, bossPower, false);
                      }
                    } else {
                      const t = curAlive[Math.floor(rand() * curAlive.length)];
                      const cntMv = cachedCounterBoss(boss, t);
                      doAttack(boss, t, cntMv, bossPower * 0.30, false);
                    }
                  }
                }
              }
            } else {
              curAlive.length = 0;
              for (let i = 0; i < allyCount; i++) if (allies[i].hp > 0) curAlive.push(allies[i]);
              if (curAlive.length) {
                const t = curAlive[Math.floor(rand() * curAlive.length)];
                const leth = t.hp > maxLethalVsAlly[t.uid] ? null : lethalMove(boss, t, normalTurnScale);
                const stMv = !leth && boss.pool.sts.length ? pickStatusMove(boss, t) : null;
                if (stMv && rand() < 0.30) {
                  if (rand() * 100 < stMv.chance * resistMult(t, stMv.status)) inflict(t, stMv.status);
                } else {
                  doAttack(boss, t, leth || cachedBestBoss(boss, t), normalTurnScale, true);
                }
              }
              postTurnStatus(boss);
            }
          } else {
            postTurnStatus(u);
          }
        }
      }
      if (boss.hp <= 0) {
        wins++;
      } else {
        bossHpLeftSum += Math.max(0, boss.hp) / Math.max(1, bossStats.hp);
      }
      sumTurns += turn;
      let kos = 0, remHp = 0, maxHp = 0;
      for (let i = 0; i < allyCount; i++) {
        if (allies[i].hp <= 0) kos++;
        remHp += Math.max(0, allies[i].hp);
        maxHp += Math.max(1, allies[i].st.hp);
      }
      sumKOs += kos;
      allyHpPctSum += remHp / Math.max(1, maxHp);
    }

    let totalAllyDmg = 0;
    for (let i = 0; i < allyCount; i++) totalAllyDmg += allyDmg[i];
    const dmgShares = Array.from(allyDmg, (d) => (totalAllyDmg > 0 ? Number((d / totalAllyDmg).toFixed(4)) : 0));
    const dmgPcts = dmgShares.map((s) => Math.round(s * 100));
    const avgHpPct = Number(((allyHpPctSum / nRuns) * 100).toFixed(1));

    return {
      winRate: Math.round((wins / nRuns) * 100),
      exactWinRate: Number(((wins / nRuns) * 100).toFixed(2)),
      wins,
      avgTurns: Number((sumTurns / nRuns).toFixed(1)),
      avgKOs: Number((sumKOs / nRuns).toFixed(1)),
      avgBossHpLeft: Math.round((bossHpLeftSum / nRuns) * 1000) / 1000,
      avgHpPct,
      dmgShares,
      dmgPcts,
      bossHp: bossStats.hp,
      bossStats: { hp: bossStats.hp, atk: bossStats.atk, def: bossStats.def, spa: bossStats.spa, spd: bossStats.spd, spe: bossStats.spe },
      chroma: isChroma,
      bossShiny,
      runs: nRuns,
      valid: true
    };
  }

  function scoreMonForBoss(bossId, eliteTier, spec, opts) {
    if (+bossId === 49300) bossId = 493;
    const { isChroma, bossShiny, rankTier, z, kn, enemyShinyBonus } = resolveBossTierParams(bossId, eliteTier, opts);
    if (!TABLES.dex[bossId] || !spec || !TABLES.dex[spec.id] || (z.wb && isArceusId(spec.id))) return null;
    const isMch = Boolean(z.mch);
    const hpBoost = isMch ? (settings.combat?.HP_BOOST ?? 1.1) : 1;
    const lv = Math.min(100, Math.max(1, spec.level || 100));
    const rawRank = Math.min(5, Math.max(0, Math.floor(spec.rank || 0)));
    const isShinyEff = Boolean(spec.shiny) && canBeShiny(spec.id);
    // Live v0.6.40 Normal Boss (tier 0) Aura: shiny mons contribute 1.0 (no Boss buff), while ranked non-shiny mons inflate Boss HP (×aura) and Power (×aura^2).
    const monAura = rankTier ? 1 : (isShinyEff ? 1 : Math.max(1, (lv / 100) * Math.pow(settings.UNDERGROUND?.RANK_STAT ?? 1.15, rawRank)));
    const marginalAura = rankTier ? 1 : (5 + monAura) / 6;
    const bossPower = kn.power * marginalAura * marginalAura;
    const normalTurnScale = bossPower * (isMch ? (settings.combat?.ENEMY_DAMAGE?.wild ?? 0.85) : 1);
    const bossHpMult = (1 + 0.7 * 5) * kn.hp * marginalAura * hpBoost;
    const weather = z.weather;
    const weatherDamage = z.weatherDamage || null;
    const isNight = zoneNightHere(z);
    const hurtDiv = ELITE_HURT[rankTier] || 60;

    const bossTypes = TABLES.dex[bossId].t;
    const bossPool = buildMovePool(bossId, 100, weather, isNight, null, weatherDamage);
    const bossStats = computeStats({ id: bossId, level: 100, rank: rankTier, foe: true, chroma: isChroma, shiny: bossShiny, shinyBonus: enemyShinyBonus, hpMult: bossHpMult });
    const bossObj = { id: bossId, level: 100, rank: rankTier, foe: true, chroma: isChroma, shiny: bossShiny, hpMult: bossHpMult, weather, weatherDamage, isNight, types: bossTypes, st: bossStats, pool: bossPool, status: null, lockCd: 0, confused: 0 };

    const monTypes = TABLES.dex[spec.id].t;
    const effShinyBonus = resolveShinyBonus(spec);
    const godStat = computeGodStat(spec);
    const monStats = computeStats({ id: spec.id, level: lv, rank: rawRank, eliteCap: rankTier, shiny: isShinyEff, shinyBonus: effShinyBonus, godStat, hpMult: hpBoost, taste: spec.taste || null, tastePct: spec.tastePct || 0, tasteStat: spec.tasteStat || null });
    const monPool = buildMovePool(spec.id, lv, weather, isNight, spec.ban, weatherDamage);
    const monObj = {
      id: spec.id, level: lv, rank: rawRank, eliteCap: rankTier, shiny: isShinyEff, shinyBonus: effShinyBonus, godStat,
      hpMult: hpBoost, taste: spec.taste || null, tastePct: spec.tastePct || 0, tasteStat: spec.tasteStat || null,
      weather, weatherDamage, isNight, ban: spec.ban || null, types: monTypes, st: monStats, pool: monPool, status: null
    };

    const bestMv = bestMoveSingle(monObj, bossObj);
    const eff = bestMv.typeless ? 1 : typeEff(bestMv.t, bossTypes);
    const effAcc = 1 / (2 - Math.min(1, bestMv.a / 100));
    const myDps = eff > 0 ? calcHit(monObj, bossObj, bestMv, bestMv.p * staticPowerMult(bestMv), eff, false, 0.925) * effAcc : 1;

    const fixedBurst = wrapFixedMove(z.burst, bossTypes, weather, isNight, weatherDamage);
    const fixedCounter = wrapFixedMove(z.counter, bossTypes, weather, isNight, weatherDamage);
    const bossBest = bestMoveSingle(bossObj, monObj);
    const bossCnt = resolveCounterMove(bossObj, monObj, fixedCounter, isMch);
    const useFixedBurst = fixedBurst && (fixedBurst.typeless || typeEff(fixedBurst.t, monTypes) > 0);
    const bossBurst = useFixedBurst ? fixedBurst : bossBest;

    const hitFromBoss = (mv, scale) => {
      const e = mv.typeless ? 1 : typeEff(mv.t, monTypes);
      if (e <= 0) return 0;
      return calcHit(bossObj, monObj, mv, mv.p * staticPowerMult(mv), e, false, 0.925) * (mv.a / 100) * scale;
    };
    const bossDps = Math.max(1,
      hitFromBoss(bossBest, normalTurnScale / 6) +
      hitFromBoss(bossCnt, bossPower * 0.30) +
      hitFromBoss(bossBurst, bossPower * (6 / 8))
    );
    const survTurns = monStats.hp / bossDps;
    const speBonus = monStats.spe >= bossStats.spe ? 1.05 : 1.0;

    // Check REAL status moves & exact per-turn DOT / Paralysis / Sleep / Confusion probabilities (matching game-app.js ba() & ot())
    let dotType = null;
    let dotProb = 0;
    let paraProb = 0;
    let sleepProb = 0;
    let confProb = 0;
    let hasRealCC = false;
    let hasStatusMove = false;
    for (let i = 0; i < monPool.sts.length; i++) {
      const mv = monPool.sts[i];
      const st = mv.status;
      if (!canGetStatus(bossObj, st) || typeEff(mv.t, bossTypes) === 0) continue;
      hasStatusMove = true;
      const ch = (mv.chance / 100) * 0.30;
      if (st === "poison" || st === "burn") {
        if (ch > dotProb) { dotProb = ch; dotType = st; }
      } else if (st === "paralysis") {
        paraProb = Math.max(paraProb, ch);
      } else if (st === "sleep") {
        sleepProb = Math.max(sleepProb, ch);
        hasRealCC = true;
      } else if (st === "confusion") {
        confProb = Math.max(confProb, ch);
        hasRealCC = true;
      }
    }
    if (bestMv.st && bestMv.st[1] > 0) {
      const st = bestMv.st[0];
      if (canGetStatus(bossObj, st)) {
        const atkRate = hasStatusMove ? 0.70 : 1.0;
        const ch = atkRate * (bestMv.a / 100) * (bestMv.st[1] / 100);
        if (st === "poison" || st === "burn") {
          if (ch > dotProb) { dotProb = ch; dotType = st; }
        } else if (st === "paralysis") {
          paraProb = Math.max(paraProb, ch);
        } else if (st === "sleep") {
          sleepProb = Math.max(sleepProb, ch);
          hasRealCC = true;
        } else if (st === "confusion") {
          confProb = Math.max(confProb, ch);
          hasRealCC = true;
        }
      }
    }
    const hasRealDot = dotProb > 0.05;

    const hpFactor = 1 / marginalAura;
    const value = myDps * hpFactor * Math.pow(Math.max(0.5, survTurns), 0.55) * speBonus;
    const burstValue = myDps * hpFactor * Math.pow(Math.max(0.5, survTurns), 0.25) * speBonus;
    const tankValue = myDps * hpFactor * Math.pow(Math.max(0.5, survTurns), 0.85) * speBonus;
    const dotDps = hasRealDot ? (bossStats.hp / hurtDiv) * Math.min(1, (4 * dotProb) / (4 * dotProb + 1)) : 0;
    const dotVal = dotDps * Math.pow(Math.max(0.5, survTurns), 0.50);
    const paraVal = paraProb > 0.05 ? (bossStats.hp / hurtDiv) * Math.min(1, (2 * paraProb) / (2 * paraProb + 1)) * Math.pow(Math.max(0.5, survTurns), 0.50) : 0;
    const ccProb = Math.max(sleepProb, confProb * 0.65, paraProb * 0.50);
    const hasParaTank = paraProb > 0.05 && survTurns >= 6;
    const ccBase = (hasRealCC || hasParaTank)
      ? (bossStats.hp / hurtDiv) * Math.min(1, (3 * ccProb) / (3 * ccProb + 1)) * 0.70 + myDps * 0.35
      : 0;
    const ccBonus = (hasRealCC || hasParaTank)
      ? ccBase * Math.pow(Math.max(0.5, survTurns), 0.55) * Math.min(1, survTurns / 6)
      : 0;
    const ccValue = (hasRealCC || hasParaTank)
      ? (tankValue + ccBonus * (sleepProb > 0.05 ? 1.6 : (hasRealCC ? 1.15 : 0.85)))
      : 0;
    const statusValue = (hasRealDot || hasRealCC || hasParaTank) ? (value + dotVal + ccBonus) : 0;

    return {
      id: spec.id,
      dps: Math.round(myDps),
      eff,
      moveKey: bestMv.key,
      survTurns: Number(survTurns.toFixed(1)),
      value,
      burstValue,
      tankValue,
      statusValue,
      ccBonus,
      ccValue,
      dotType,
      dotProb: Number(dotProb.toFixed(3)),
      dotVal,
      paraVal,
      hasRealDot,
      hasRealCC
    };
  }

  function optimizeBossSquad(bossId, eliteTier, candidateSpecs, opts) {
    const { isChroma, rankTier, effectiveTier } = resolveBossTierParams(bossId, eliteTier, opts);
    const tier = effectiveTier;
    const elite = rankTier >= 1;
    const maxLeg = opts && opts.maxLeg !== undefined ? opts.maxLeg : (elite ? (settings.ELITE?.LEGENDS ?? 1) : 6);
    const oneSpecies = !(opts && opts.oneSpecies === false);
    const baseLegal = opts && typeof opts.isLegal === "function" ? opts.isLegal : () => true;
    const isLegal = (team, cand) =>
      isLegalAddition(team, cand, { elite, maxLeg, allowDupSpecies: !oneSpecies }) &&
      baseLegal(team, cand);
    const simOpts = opts && (opts.night !== undefined || opts.chroma !== undefined || opts.bossShiny !== undefined)
      ? {
        ...(opts.night !== undefined ? { night: Boolean(opts.night) } : {}),
        ...(opts.chroma !== undefined ? { chroma: Boolean(opts.chroma) } : {}),
        ...(opts.bossShiny !== undefined ? { bossShiny: Boolean(opts.bossShiny) } : {})
      }
      : undefined;
    const useStatus = !(opts && opts.useStatus === false);

    const scored = [];
    const ownOnly = isArceusId(bossId);
    for (let i = 0; i < (candidateSpecs || []).length; i++) {
      const sp = candidateSpecs[i];
      if (ownOnly && isBorrowedMon(sp)) continue;
      const sc = scoreMonForBoss(bossId, tier, sp, simOpts);
      if (sc) scored.push({ spec: sp, sc, isLeg: Boolean(TABLES.dex[sp.id]?.l) });
    }
    if (!scored.length) return { squad: [], sim: null };

    const fillLegal = (ordered, initial) => {
      const chosen = initial ? initial.slice() : [];
      const chosenSet = new Set(chosen.map(x => x.spec));
      let legCnt = chosen.filter(x => x.isLeg).length;
      for (let i = 0; i < ordered.length && chosen.length < 6; i++) {
        const item = ordered[i];
        if (chosenSet.has(item.spec)) continue;
        if (item.isLeg && legCnt >= maxLeg) continue;
        if (!isLegal(chosen.map(x => x.spec), item.spec)) continue;
        chosen.push(item);
        chosenSet.add(item.spec);
        if (item.isLeg) legCnt++;
      }
      return chosen;
    };

    // Exact team-level DOT & Paralysis de-confliction (mirrors game-app.js ot() STATUS_TEAM + STATUS_PARA_COST)
    const teamSynergyScore = (team) => {
      const baseSum = team.reduce((s, x) => s + x.sc.value, 0);
      if (!useStatus) return baseSum;
      const dots = team.filter(x => x.sc.dotVal > 0).sort((a, b) => b.sc.dotVal - a.sc.dotVal);
      let dotSum = 0;
      if (dots.length >= 1) dotSum += dots[0].sc.dotVal;
      // 2nd DOT only adds minor backup value if 1st DOT has low trigger probability (<20%), otherwise 0 (conflicts!)
      if (dots.length >= 2 && dots[0].sc.dotProb < 0.20) dotSum += dots[1].sc.dotVal * 0.35;
      // Paralysis conflicts with Burn/Poison DOT (STATUS_PARA_COST = 1)
      const paraPen = dotSum > 0 ? team.reduce((s, x) => s + x.sc.paraVal, 0) : 0;
      return baseSum + dotSum - paraPen;
    };
    const cmpTie = (a, b) => {
      const shDiff = (b.spec.shiny ? 1 : 0) - (a.spec.shiny ? 1 : 0);
      if (shDiff) return shDiff;
      const idleDiff = (!b.spec._busy ? 1 : 0) - (!a.spec._busy ? 1 : 0);
      if (idleDiff) return idleDiff;
      return (b.spec.rank || 0) - (a.spec.rank || 0);
    };
    const cmpBy = (fn) => (a, b) => {
      const diff = fn(b) - fn(a);
      if (Math.abs(diff) > 1e-6) return diff;
      return cmpTie(a, b);
    };
    const buildSynergySeed = () => {
      const chosen = [];
      const pool = scored.slice();
      let legCnt = 0;
      while (chosen.length < 6 && pool.length) {
        let bestIdx = -1, bestSc = -1e18;
        for (let i = 0; i < pool.length; i++) {
          const item = pool[i];
          if (item.isLeg && legCnt >= maxLeg) continue;
          if (!isLegal(chosen.map(x => x.spec), item.spec)) continue;
          const sc = teamSynergyScore(chosen.concat([item]));
          if (sc > bestSc + 1e-6 || (bestIdx >= 0 && Math.abs(sc - bestSc) <= 1e-6 && cmpTie(pool[bestIdx], item) > 0)) {
            bestSc = sc;
            bestIdx = i;
          }
        }
        if (bestIdx < 0) break;
        const picked = pool.splice(bestIdx, 1)[0];
        chosen.push(picked);
        if (picked.isLeg) legCnt++;
      }
      return chosen;
    };

    const byVal = scored.slice().sort(cmpBy(x => x.sc.value));
    const byBurst = scored.slice().sort(cmpBy(x => x.sc.burstValue));
    const byTank = scored.slice().sort(cmpBy(x => x.sc.tankValue));
    const byEffBurst = scored.slice().sort(cmpBy(x => x.sc.eff * x.sc.burstValue));
    const byStatus = scored.filter(x => x.sc.statusValue > 0).sort(cmpBy(x => x.sc.statusValue));
    const byCC = scored.filter(x => x.sc.ccValue > 0).sort(cmpBy(x => x.sc.ccValue));

    const seeds = [];
    const seenKeys = new Set();
    const addSeed = (arr) => {
      if (!arr || !arr.length) return;
      const k = arr.map(x => String(x.spec.uid ?? x.spec._instanceKey ?? `${x.spec.shiny ? "s:" : "n:"}${x.spec.id}:${x.spec.rank || 0}`)).sort().join(",");
      if (!seenKeys.has(k)) { seenKeys.add(k); seeds.push(arr); }
    };
    // Caller-provided extraSeeds (e.g. [e5Ref.squad] when optimizing Chroma tier 6) evaluated first so identical 6-mon squads preserve seed order
    if (Array.isArray(opts && opts.extraSeeds)) {
      const byRef = new Map();
      const byUid = new Map();
      const byInst = new Map();
      const byMonRef = new Map();
      for (let i = 0; i < scored.length; i++) {
        const item = scored[i];
        const sp = item.spec;
        byRef.set(sp, item);
        if (sp.uid != null && !byUid.has(sp.uid)) byUid.set(sp.uid, item);
        if (sp._instanceKey != null && !byInst.has(sp._instanceKey)) byInst.set(sp._instanceKey, item);
        if (sp._mon != null && !byMonRef.has(sp._mon)) byMonRef.set(sp._mon, item);
      }
      for (let ei = 0; ei < opts.extraSeeds.length; ei++) {
        const rawSeed = opts.extraSeeds[ei];
        if (!Array.isArray(rawSeed) || !rawSeed.length || rawSeed.length > 6) continue;
        const built = [];
        const usedScored = new Set();
        let validSeed = true;
        for (let mi = 0; mi < rawSeed.length; mi++) {
          const raw = rawSeed[mi];
          if (!raw || raw.id == null || !TABLES.dex[raw.id]) { validSeed = false; break; }
          let item = byRef.get(raw)
            || (raw.uid != null ? byUid.get(raw.uid) : null)
            || (raw._instanceKey != null ? byInst.get(raw._instanceKey) : null)
            || (raw._mon != null ? byMonRef.get(raw._mon) : null)
            || null;
          if (item && usedScored.has(item)) item = null;
          if (!item) {
            const rawShiny = Boolean(raw.shiny);
            const rawRank = Math.floor(raw.rank || 0);
            const rawLv = Math.min(100, Math.max(1, raw.level || 100));
            for (let si = 0; si < scored.length; si++) {
              const cand = scored[si];
              if (usedScored.has(cand)) continue;
              const cs = cand.spec;
              if (Number(cs.id) === Number(raw.id) && Boolean(cs.shiny) === rawShiny && Math.floor(cs.rank || 0) === rawRank && Math.min(100, Math.max(1, cs.level || 100)) === rawLv) {
                item = cand;
                break;
              }
            }
          }
          if (item) {
            usedScored.add(item);
          } else {
            const sc = scoreMonForBoss(bossId, tier, raw, simOpts);
            if (!sc) { validSeed = false; break; }
            item = { spec: raw, sc, isLeg: Boolean(TABLES.dex[raw.id]?.l) };
          }
          if (!isLegal(built.map(x => x.spec), item.spec)) { validSeed = false; break; }
          built.push(item);
        }
        if (validSeed && built.length) addSeed(built);
      }
    }
    const valSeed = fillLegal(byVal, []);
    addSeed(buildSynergySeed());
    addSeed(valSeed);
    addSeed(fillLegal(byBurst, []));
    addSeed(fillLegal(byEffBurst, []));
    if (isChroma || rankTier >= 4) addSeed(fillLegal(byTank, []));
    // Dedicated DOT/status seed if useStatus is enabled and valSeed does NOT already include a strong DOT unit
    const valHasStrongDot = valSeed.some(x => x.sc.dotProb >= 0.20);
    if (useStatus && !valHasStrongDot && byStatus.length) {
      const topSt = byStatus.find(x => (!x.isLeg || maxLeg > 0) && isLegal([], x.spec));
      if (topSt) addSeed(fillLegal(byVal, [topSt]));
    }
    // Dedicated Sleep/CC/Status+Tank seed (prioritizes high-survival real-CC tanks like Mega Gardevoir 72821)
    if (useStatus && byCC.length) {
      const topCC = byCC.find(x => (!x.isLeg || maxLeg > 0) && isLegal([], x.spec));
      if (topCC) {
        if (isChroma || rankTier >= 4) addSeed(fillLegal(byTank, [topCC]));
        addSeed(fillLegal(byVal, [topCC]));
      }
    }

    const shinyCount = (team) => (team || []).reduce((s, x) => s + (x.spec?.shiny ? 1 : 0), 0);
    const isBetter = (a, b, teamA, teamB) => {
      if (!b) return true;
      if (a.winRate !== b.winRate) return a.winRate > b.winRate;
      const hpA = a.avgBossHpLeft ?? 1;
      const hpB = b.avgBossHpLeft ?? 1;
      if (a.winRate === 0) {
        if (Math.abs(hpA - hpB) > 0.005) return hpA < hpB;
        if (Math.abs(a.avgTurns - b.avgTurns) > 0.3) return a.avgTurns > b.avgTurns;
        return shinyCount(teamA) > shinyCount(teamB);
      }
      if (a.winRate < 100) {
        if (Math.abs(hpA - hpB) > 0.005) return hpA < hpB;
        if (Math.abs(a.avgKOs - b.avgKOs) > 0.15) return a.avgKOs < b.avgKOs;
        if (Math.abs(a.avgTurns - b.avgTurns) > 0.3) return a.avgTurns < b.avgTurns;
        return shinyCount(teamA) > shinyCount(teamB);
      }
      if (Math.abs(a.avgTurns - b.avgTurns) > 0.3) return a.avgTurns < b.avgTurns;
      if (Math.abs(a.avgKOs - b.avgKOs) > 0.05) return a.avgKOs < b.avgKOs;
      return shinyCount(teamA) > shinyCount(teamB);
    };

    const seedResults = new Array(seeds.length);
    let bestIdx = 0;
    for (let i = 0; i < seeds.length; i++) {
      const s = simulateBossSquad(bossId, tier, seeds[i].map(x => x.spec), 50, simOpts);
      seedResults[i] = { team: seeds[i], sim: s };
      if (i > 0 && isBetter(s, seedResults[bestIdx].sim, seeds[i], seedResults[bestIdx].team)) {
        bestIdx = i;
      }
    }
    let bestTeam = seedResults[bestIdx].team.slice();
    let bestSim = seedResults[bestIdx].sim;

    // In noisy low/mid-WR regime (0 < WR < 70), re-evaluate top contending seeds at 100 runs so coin-flip noise doesn't pick a weaker seed
    if (bestSim.winRate > 0 && bestSim.winRate < 70) {
      const contenders = seedResults
        .filter((r, idx) => idx === bestIdx || r.sim.winRate >= bestSim.winRate - 14 || r.sim.avgBossHpLeft <= bestSim.avgBossHpLeft + 0.06)
        .sort((a, b) => (isBetter(a.sim, b.sim, a.team, b.team) ? -1 : (isBetter(b.sim, a.sim, b.team, a.team) ? 1 : 0)))
        .slice(0, 3);
      let refTeam = null;
      let refSim = null;
      for (let ci = 0; ci < contenders.length; ci++) {
        const s100 = simulateBossSquad(bossId, tier, contenders[ci].team.map(x => x.spec), 100, simOpts);
        if (isBetter(s100, refSim, contenders[ci].team, refTeam)) {
          refTeam = contenders[ci].team;
          refSim = s100;
        }
      }
      if (refTeam && refSim) {
        bestTeam = refTeam.slice();
        bestSim = refSim;
      }
    }

    // Real-engine local search across diverse bench (up to 2 passes when WR < 95 and pass 1 improves)
    if (bestTeam.length === 6 && scored.length > 6 && (bestSim.winRate < 98 || bestSim.avgTurns > 8)) {
      const fastMode = bestSim.winRate >= 98;
      const evalRuns = fastMode ? 40 : 60;
      const inTeam = new Set(bestTeam.map(x => x.spec));
      const buildBench = (isSecondPass) => {
        const maxBench = fastMode ? 6 : (isSecondPass ? 6 : 10);
        const benchMap = new Map();
        const addBench = (list, limit) => {
          let added = 0;
          for (let i = 0; i < list.length && added < limit && benchMap.size < maxBench; i++) {
            if (!inTeam.has(list[i].spec) && !benchMap.has(list[i].spec)) {
              benchMap.set(list[i].spec, list[i]);
              added++;
            }
          }
        };
        // Always include top real-CC/Sleep/Paralyze tanks even when the team already has a DOT user
        if (useStatus && byCC.length) addBench(byCC, fastMode ? 1 : 2);
        if (isChroma || rankTier >= 4) addBench(byTank, fastMode ? 1 : 3);
        addBench(byVal, fastMode ? 2 : 3);
        if (useStatus && !bestTeam.some(x => x.sc.dotProb >= 0.20)) addBench(byStatus, fastMode ? 1 : 2);
        addBench(byBurst, fastMode ? 2 : 2);
        addBench(byEffBurst, fastMode ? 1 : 2);
        addBench(byVal.filter(x => x.spec.shiny), 1);
        return Array.from(benchMap.values());
      };

      const maxPasses = bestSim.winRate < 95 ? 2 : 1;
      for (let pass = 0; pass < maxPasses; pass++) {
        const bench = buildBench(pass > 0);
        let passImproved = false;

        for (let slot = 0; slot < 6; slot++) {
          const cur = bestTeam[slot];
          const others = bestTeam.filter((_, j) => j !== slot);
          const otherLegs = others.filter(x => x.isLeg).length;
          const curWr = bestSim.winRate;
          const curHp = bestSim.avgBossHpLeft ?? 1;
          const noisyLowWr = curWr > 0 && curWr < 65;
          const probeRuns = fastMode
            ? 15
            : (noisyLowWr ? Math.min(evalRuns, Math.max(40, Math.round(evalRuns * 0.65))) : 25);

          // Probe all legal bench candidates for this slot, then confirm only the top 2 promising candidates
          const promising = [];
          for (let bi = 0; bi < bench.length; bi++) {
            const cand = bench[bi];
            if (inTeam.has(cand.spec)) continue;
            if (cand.isLeg && otherLegs >= maxLeg) continue;
            if (!isLegal(others.map(x => x.spec), cand.spec)) continue;
            const trial = others.concat([cand]);
            const trialSpecs = trial.map(x => x.spec);
            // Two-stage quick-reject screen in noisy low-WR regime: skip 40-run probe if 15-run check clearly degrades boss HP & WR
            if (noisyLowWr && probeRuns > 20) {
              const quick = simulateBossSquad(bossId, tier, trialSpecs, 15, simOpts);
              const qHp = quick.avgBossHpLeft ?? 1;
              if (qHp > curHp + 0.035 && quick.winRate < curWr - 8) continue;
              if (curWr >= 15 && quick.winRate === 0 && qHp > curHp + 0.02) continue;
            }
            const probe = simulateBossSquad(bossId, tier, trialSpecs, probeRuns, simOpts);
            const pHp = probe.avgBossHpLeft ?? 1;
            let looksBetter = false;
            if (curWr === 0) {
              looksBetter = probe.winRate > 0 || pHp < curHp - 0.015;
            } else if (noisyLowWr) {
              looksBetter =
                probe.winRate > curWr + 2 ||
                (probe.winRate >= curWr - 2 && pHp <= curHp + 0.01) ||
                pHp < curHp - 0.015;
            } else {
              looksBetter =
                probe.winRate > curWr + 4 ||
                (probe.winRate >= curWr - 1 && probe.winRate >= 90 && probe.avgTurns < bestSim.avgTurns - 0.5) ||
                (Math.abs(probe.winRate - curWr) <= 4 && probe.avgTurns < bestSim.avgTurns - 1.0) ||
                (curWr < 100 && probe.winRate >= curWr - 1 && pHp < curHp - 0.015);
            }
            if (looksBetter) promising.push({ cand, trial, probe });
          }
          if (!promising.length) continue;
          promising.sort((a, b) => (isBetter(a.probe, b.probe, a.trial, b.trial) ? -1 : (isBetter(b.probe, a.probe, b.trial, a.trial) ? 1 : 0)));
          const topPromising = promising.slice(0, 2);

          let swapItem = null;
          for (let pi = 0; pi < topPromising.length; pi++) {
            const { cand, trial, probe } = topPromising[pi];
            const needHighConfirm = !fastMode && ((bestSim.winRate > 0 && bestSim.winRate < 70) || (bestSim.winRate === 0 && probe.winRate > 0));
            const confirmRuns = needHighConfirm ? Math.max(evalRuns, 100) : evalRuns;
            if (needHighConfirm && bestSim.runs < confirmRuns) {
              const curTeamForRef = swapItem ? others.concat([swapItem]) : bestTeam;
              bestSim = simulateBossSquad(bossId, tier, curTeamForRef.map(x => x.spec), confirmRuns, simOpts);
            }
            const confirm = simulateBossSquad(bossId, tier, trial.map(x => x.spec), confirmRuns, simOpts);
            const bWr = bestSim.winRate;
            const bHp = bestSim.avgBossHpLeft ?? 1;
            const cHp = confirm.avgBossHpLeft ?? 1;
            let reallyBetter = false;
            if (bWr === 0) {
              reallyBetter =
                confirm.winRate > 0 ||
                cHp < bHp - 0.01 ||
                (Math.abs(cHp - bHp) <= 0.005 && confirm.avgTurns > bestSim.avgTurns + 0.5);
            } else if (bWr < 70) {
              reallyBetter =
                confirm.winRate > bWr + 3 ||
                (confirm.winRate >= bWr + 1 && cHp < bHp - 0.015) ||
                (confirm.winRate === bWr && cHp < bHp - 0.025);
            } else {
              reallyBetter =
                confirm.winRate > bWr + 3 ||
                (bWr < 100 && confirm.winRate >= bWr + 1 && cHp < bHp - 0.015) ||
                (confirm.winRate >= bWr - 1 && confirm.winRate >= 90 && confirm.avgTurns < bestSim.avgTurns - 0.4) ||
                (Math.abs(confirm.winRate - bWr) <= 2 && confirm.avgTurns < bestSim.avgTurns - 0.8 && confirm.avgKOs <= bestSim.avgKOs);
            }
            if (reallyBetter) {
              bestSim = confirm;
              swapItem = cand;
            }
          }
          if (swapItem) {
            inTeam.delete(cur.spec);
            bestTeam[slot] = swapItem;
            inTeam.add(swapItem.spec);
            passImproved = true;
          }
        }
        if (!passImproved || bestSim.winRate >= 95) break;
      }
    }

    const finalSim = simulateBossSquad(bossId, tier, bestTeam.map(x => x.spec), 100, simOpts);
    return { squad: bestTeam.map(x => x.spec), sim: finalSim };
  }

  // Exact League Elite (联盟精英) 6 Regions × All Elite Four & Champions
  const LEAGUES = {
    kanto: {
      key: "kanto", name: "关都联盟", gemTypes: ["ice", "fighting", "ghost", "dragon", "normal"],
      trainers: [
        { name: "科拿", type: "ice", champion: false, power: 0.36, team: [87, 91, 73, 80, 124, 131] },
        { name: "希巴", type: "fighting", champion: false, power: 0.48, team: [95, 107, 57, 106, 95, 68] },
        { name: "菊子", type: "ghost", champion: false, power: 0.73, team: [94, 42, 110, 93, 24, 94] },
        { name: "渡", type: "dragon", champion: false, power: 0.57, team: [130, 148, 117, 148, 142, 149] },
        { name: "冠军·青绿", type: "normal", champion: true, power: 1.72, team: [18, 65, 112, 103, 59, 9] }
      ]
    },
    johto: {
      key: "johto", name: "城都联盟", gemTypes: ["psychic", "poison", "fighting", "dark", "dragon"],
      trainers: [
        { name: "一树", type: "psychic", champion: false, power: 0.40, team: [178, 203, 124, 103, 80, 178] },
        { name: "阿桔", type: "poison", champion: false, power: 0.57, team: [168, 49, 73, 205, 89, 169] },
        { name: "希巴", type: "fighting", champion: false, power: 0.75, team: [237, 106, 107, 95, 214, 68] },
        { name: "梨花", type: "dark", champion: false, power: 0.82, team: [197, 45, 215, 198, 94, 229] },
        { name: "冠军·渡", type: "dragon", champion: true, power: 1.20, team: [130, 149, 149, 142, 6, 149] }
      ]
    },
    hoenn: {
      key: "hoenn", name: "丰缘联盟", gemTypes: ["dark", "ghost", "ice", "dragon", "steel"],
      trainers: [
        { name: "花月", type: "dark", champion: false, power: 0.42, team: [262, 275, 332, 342, 302, 359] },
        { name: "芙蓉", type: "ghost", champion: false, power: 0.47, team: [356, 354, 302, 355, 354, 356] },
        { name: "波妮", type: "ice", champion: false, power: 0.63, team: [364, 362, 364, 362, 365, 365] },
        { name: "源治", type: "dragon", champion: false, power: 0.52, team: [372, 334, 330, 230, 330, 373] },
        { name: "冠军·大吾", type: "steel", champion: true, power: 1.11, team: [227, 344, 306, 346, 348, 376] }
      ]
    },
    sinnoh: {
      key: "sinnoh", name: "神奥联盟", gemTypes: ["bug", "ground", "fire", "psychic", "dragon"],
      trainers: [
        { name: "阿柳", type: "bug", champion: false, power: 0.48, team: [269, 267, 416, 214, 452] },
        { name: "菊野", type: "ground", champion: false, power: 0.72, team: [340, 472, 76, 464, 450] },
        { name: "大叶", type: "fire", champion: false, power: 0.80, team: [229, 136, 78, 392, 467] },
        { name: "悟松", type: "psychic", champion: false, power: 0.85, team: [122, 203, 308, 65, 437] },
        { name: "冠军·竹兰", type: "dragon", champion: true, power: 1.15, team: [442, 407, 468, 448, 350, 445] }
      ]
    },
    unova: {
      key: "unova", name: "合众联盟", gemTypes: ["ghost", "dark", "psychic", "fighting", "dragon"],
      trainers: [
        { name: "婉龙", type: "ghost", champion: false, power: 0.89, team: [563, 593, 623, 609] },
        { name: "越橘", type: "dark", champion: false, power: 1.00, team: [560, 510, 553, 625] },
        { name: "嘉德丽雅", type: "psychic", champion: false, power: 0.86, team: [579, 518, 561, 576] },
        { name: "连武", type: "fighting", champion: false, power: 0.86, team: [538, 539, 534, 620] },
        { name: "N", type: "dragon", champion: false, power: 0.78, team: [565, 584, 567, 571, 601, 643], nightTeam: [565, 584, 567, 571, 601, 644] },
        { name: "冠军·魁奇思", type: "dark", champion: true, power: 0.83, team: [563, 626, 537, 625, 604, 635] }
      ]
    },
    kalos: {
      key: "kalos", name: "卡洛斯联盟", gemTypes: ["fire", "water", "steel", "dragon", "fairy"],
      trainers: [
        { name: "帕琦拉", type: "fire", champion: false, power: 0.55, team: [668, 324, 609, 663, 72291] },
        { name: "志糜", type: "water", champion: false, power: 0.48, team: [693, 130, 121, 689, 72601] },
        { name: "雁铠", type: "steel", champion: false, power: 0.55, team: [707, 476, 227, 681, 72121] },
        { name: "朵拉塞娜", type: "dragon", champion: false, power: 0.55, team: [691, 621, 330, 715, 73341] },
        { name: "冠军·卡露妮", type: "fairy", champion: true, power: 1.00, team: [701, 697, 699, 711, 706, 72821] }
      ]
    }
  };

  const LEAGUE_TEAM_APART = TEAM_APART;

  // Live v0.6.28 Oa(a, b): strips status, uses maxHp, 0.925 roll, no crit, unscaled enemy dmg
  function matchupScore2v2(a, b) {
    const ca = a.status ? { ...a, status: null } : a;
    const cb = b.status ? { ...b, status: null } : b;
    const mvA = bestMoveSingle(ca, cb);
    const effA = mvA.typeless ? 1 : typeEff(mvA.t, cb.types);
    const dA = effA > 0 ? calcHit(ca, cb, mvA, mvA.p, effA, false, 0.925) * (mvA.a / 100) : 0;
    const tKill = dA > 0 ? Math.max(1, cb.st.hp / dA) : 1000;
    const mvB = bestMoveSingle(cb, ca);
    const effB = mvB.typeless ? 1 : typeEff(mvB.t, ca.types);
    const dB = effB > 0 ? calcHit(cb, ca, mvB, mvB.p, effB, false, 0.925) * (mvB.a / 100) : 0;
    const tDie = dB > 0 ? Math.max(1, ca.st.hp / dB) : 1000;
    return Math.log2(tDie / tKill);
  }

  // Optimizer heuristic score: accounts for enemy gym damage multiplier and speed edge
  function leagueEvalScore(a, b, foeDmgScale) {
    const ca = a.status ? { ...a, status: null } : a;
    const cb = b.status ? { ...b, status: null } : b;
    const mvA = bestMoveSingle(ca, cb);
    const effA = mvA.typeless ? 1 : typeEff(mvA.t, cb.types);
    const dA = effA > 0 ? calcHit(ca, cb, mvA, mvA.p, effA, false, 0.925) * (mvA.a / 100) : 0;
    const tKill = dA > 0 ? Math.max(1, cb.st.hp / dA) : 1000;
    const mvB = bestMoveSingle(cb, ca);
    const effB = mvB.typeless ? 1 : typeEff(mvB.t, ca.types);
    const rawDB = effB > 0 ? calcHit(cb, ca, mvB, mvB.p, effB, false, 0.925) : 0;
    const dB = rawDB > 0 ? Math.max(1, Math.round(rawDB * (foeDmgScale || 1))) * (mvB.a / 100) : 0;
    const tDie = dB > 0 ? Math.max(1, ca.st.hp / dB) : 1000;
    const speEdge = ca.st.spe > cb.st.spe ? 0.15 : (ca.st.spe < cb.st.spe ? -0.15 : 0);
    return Math.log2(tDie / tKill) + speEdge;
  }

  function simulateLeagueSquad(regionKey, eliteTier, squadSpecs, runs, opts) {
    const league = LEAGUES[regionKey];
    const nRuns = Math.max(1, runs || 50);
    const tier = Math.min(5, Math.max(0, Number(eliteTier) || 0));
    const autoSwitch = !(opts && opts.autoSwitch === false);
    const isNight = Boolean(opts && opts.night);
    const validSquad = (squadSpecs || []).filter(sp => sp && TABLES.dex[sp.id]);
    if (!league || !validSquad.length) {
      return {
        winRate: 0, exactWinRate: 0, wins: 0, avgTurns: 0, seqAvgTurns: 0, indepAvgTurns: 0, avgKOs: 0, avgKOsPerTrainer: 0, totalKOs: 0,
        avgTrainersCleared: 0, avgSeqCleared: 0, avgFoeHpLeft: 1,
        avgHpPct: 0, avgHpPctOnWins: 0, avgHpPctPlayed: 0, dmgShares: [], dmgPcts: [],
        trainerWinRates: [], runs: nRuns, valid: false
      };
    }

    const resistBase = ELITE_RESIST[tier] || 1;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const allyTemplates = validSquad.map((sp, i) => {
      const lv = Math.min(100, Math.max(1, sp.level || 100));
      const effShinyBonus = resolveShinyBonus(sp);
      const godStat = computeGodStat(sp);
      return {
        uid: i, id: sp.id, level: lv, rank: sp.rank || 0, eliteCap: tier, shiny: Boolean(sp.shiny), shinyBonus: effShinyBonus, godStat,
        hpMult: hpBoost, taste: sp.taste || null, tastePct: sp.tastePct || 0, tasteStat: sp.tasteStat || null,
        isNight, ban: sp.ban || null, types: TABLES.dex[sp.id].t,
        st: computeStats({ id: sp.id, level: lv, rank: sp.rank || 0, eliteCap: tier, shiny: Boolean(sp.shiny), shinyBonus: effShinyBonus, godStat, hpMult: hpBoost, taste: sp.taste || null, tastePct: sp.tastePct || 0, tasteStat: sp.tasteStat || null }),
        pool: buildMovePool(sp.id, lv, null, isNight, sp.ban)
      };
    });

    const trainerTemplates = league.trainers.map((tr, ti) => {
      const teamIds = (isNight && tr.nightTeam) ? tr.nightTeam : tr.team;
      const gymHpMult = hpBoost * 1.3 * (tr.power || 1) * Math.pow(Math.max(1, 6 / teamIds.length), 0.7);
      const dmgScale = 1.3 * (tr.power || 1);
      const foes = teamIds.map((id, fi) => ({
        uid: 100 + ti * 10 + fi, fidx: fi, id, level: 100, types: TABLES.dex[id].t,
        st: computeStats({ id, level: 100, rank: tier, foe: true, shiny: false, hpMult: gymHpMult }),
        pool: buildMovePool(id, 100, null, isNight)
      }));
      // Precompute exact live Oa(ally, foe) matrix (status-stripped, maxHp, unscaled foe dmg)
      const oaMatrix = allyTemplates.map(a => foes.map(f => matchupScore2v2(a, f)));
      return { tr, dmgScale, foes, oaMatrix };
    });

    let regHash = 17;
    for (let i = 0; i < regionKey.length; i++) regHash = (regHash * 31 + regionKey.charCodeAt(i)) >>> 0;
    const seedOffset = opts && Number.isFinite(Number(opts.seedOffset)) ? (Math.floor(Number(opts.seedOffset)) >>> 0) : 0;
    let seed = (regHash * 9301 + tier * 49297 + nRuns * 233 + seedOffset + (autoSwitch ? 7 : 13) + (isNight ? 29 : 0) + validSquad.reduce((a, s) => a + s.id * 17 + (s.rank || 0) * 31, 0)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const numTrainers = trainerTemplates.length;
    const allyCount = allyTemplates.length;
    const allyDmg = new Float64Array(allyCount);
    let winWeightedHpPctSum = 0;
    let playedHpPctSum = 0;
    let totalPlayedTrainers = 0;
    let fullWins = 0, seqSumTurns = 0, indepSumTurns = 0, seqSumKOs = 0, indepSumKOs = 0, totalTrainersWon = 0, sumSeqCleared = 0, sumFoeHpLeft = 0;
    const trainerWins = new Array(numTrainers).fill(0);
    const trainerCumWins = new Array(numTrainers).fill(0);
    const trainerReached = new Array(numTrainers).fill(0);
    const trainerKOs = new Array(numTrainers).fill(0);
    const trainerTurns = new Array(numTrainers).fill(0);

    for (let r = 0; r < nRuns; r++) {
      let clearedAll = true;
      let seqCleared = 0;
      let runSeqHpPctSum = 0;

      for (let ti = 0; ti < numTrainers; ti++) {
        const reachedThisTrainer = clearedAll;
        if (reachedThisTrainer) trainerReached[ti]++;
        const { dmgScale, foes: foeTpls, oaMatrix } = trainerTemplates[ti];
        // Heal team & clear all statuses before every trainer (live heal node before every gym)
        const allies = allyTemplates.map(t => ({
          uid: t.uid, id: t.id, level: t.level, rank: t.rank, eliteCap: t.eliteCap, shiny: t.shiny, shinyBonus: t.shinyBonus, godStat: t.godStat,
          hpMult: t.hpMult, taste: t.taste, tastePct: t.tastePct, tasteStat: t.tasteStat, isNight: t.isNight, ban: t.ban,
          types: t.types, st: t.st, pool: t.pool, hp: t.st.hp,
          isFoe: false, status: null, confused: 0, sleep: 0, bit: 0, sr: 0, missedPrev: false
        }));
        const foes = foeTpls.map(t => ({
          uid: t.uid, fidx: t.fidx, id: t.id, level: t.level, rank: tier, isNight,
          types: t.types, st: t.st, pool: t.pool, hp: t.st.hp,
          isFoe: true, status: null, confused: 0, sleep: 0, bit: 0, sr: 0, missedPrev: false, dotByAlly: -1
        }));

        const resistMult = (tgt, status) => {
          const base = tgt.isFoe ? resistBase : 1;
          if (!RESIST_ON[status]) return base;
          return base * Math.max(0.25, Math.pow(0.6, tgt.sr || 0));
        };
        const inflict = (tgt, status, srcAllyIdx = -1) => {
          const st = status === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : status;
          if (!canGetStatus(tgt, st)) return false;
          if (st === "confusion") { tgt.confused = 2 + Math.floor(rand() * 4); return true; }
          tgt.status = st; tgt.bit = 0;
          if (tgt.isFoe) {
            tgt.dotByAlly = (st === "burn" || st === "poison") && srcAllyIdx >= 0 ? srcAllyIdx : -1;
          }
          if (st === "sleep") tgt.sleep = 1 + Math.floor(rand() * 3);
          if (RESIST_ON[st]) tgt.sr = (tgt.sr || 0) + 1;
          return true;
        };
        const doHit = (att, tgt, forcedMv, scale) => {
          const mv = forcedMv || bestMoveSingle(att, tgt);
          if (mv.p <= 0) return 0;
          if (att.missedPrev) att.missedPrev = false;
          else if (rand() * 100 > mv.a) { att.missedPrev = true; return 0; }
          const eff = mv.typeless ? 1 : typeEff(mv.t, tgt.types);
          if (eff === 0) return 0;
          const hpArr = mv.typeless ? null : moveHitPowers(mv, rand);
          let dmg = 0;
          if (hpArr) {
            let rem = tgt.hp;
            for (let i = 0; i < hpArr.length && rem > 0; i++) {
              let hd = calcHit(att, tgt, mv, hpArr[i], eff, rand() < (settings.combat?.CRIT_CHANCE ?? 1 / 24), 0.85 + rand() * 0.15);
              if (scale !== 1) hd = Math.max(1, Math.round(hd * scale));
              dmg += hd; rem -= hd;
            }
          } else {
            dmg = calcHit(att, tgt, mv, mv.p, eff, rand() < (settings.combat?.CRIT_CHANCE ?? 1 / 24), 0.85 + rand() * 0.15);
            if (scale !== 1) dmg = Math.max(1, Math.round(dmg * scale));
          }
          const dealt = Math.min(tgt.hp, dmg);
          tgt.hp -= dealt;
          if (reachedThisTrainer && !att.isFoe && tgt.isFoe && dealt > 0) allyDmg[att.uid] += dealt;
          if (mv.dr && dealt > 0 && att.hp > 0) att.hp = Math.min(att.st.hp, att.hp + Math.max(1, Math.ceil(att.st.hp * mv.dr)));
          if (dealt > 0 && tgt.hp > 0) {
            applyCureOnHit(mv, dealt, tgt);
            if (tgt.status === "freeze" && mv.t === "fire") tgt.status = null;
            if (mv.st) {
              const stKey = mv.st[0] === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : mv.st[0];
              if (rand() * 100 < mv.st[1] * resistMult(tgt, stKey)) inflict(tgt, stKey, !att.isFoe ? att.uid : -1);
            }
          }
          return dealt;
        };
        let roundActive = false;
        const preStatus = (u) => {
          if (u.status === "sleep") { if (u.sleep > 0) { u.sleep--; return true; } u.status = null; }
          else if (u.status === "freeze") { if (rand() >= 0.2) return true; u.status = null; }
          else if (u.status === "paralysis") { u.bit++; if (rand() < 0.25) return true; }
          if (u.confused) {
            if (--u.confused <= 0) u.confused = 0;
            else if (rand() < 0.33) {
              const sd = Math.max(1, Math.floor((2 * u.level / 5 + 2) * 40 * u.st.atk / Math.max(1, u.st.def) / 50 + 2));
              u.hp = Math.max(0, u.hp - sd);
              roundActive = true;
              return true;
            }
          }
          return false;
        };
        const postStatus = (u) => {
          if (u.hp <= 0) return;
          if (u.status === "paralysis") { if (u.bit >= 3) { u.status = null; u.bit = 0; } }
          else if (u.status === "burn" || u.status === "poison") {
            const dotDmg = Math.max(1, Math.floor(u.st.hp / 8));
            const dotDealt = Math.min(u.hp, dotDmg);
            u.hp = Math.max(0, u.hp - dotDmg);
            if (reachedThisTrainer && u.isFoe && u.dotByAlly >= 0 && u.dotByAlly < allyCount) {
              allyDmg[u.dotByAlly] += dotDealt;
            }
            roundActive = true;
            if (++u.bit >= 5 && u.hp > 0) {
              u.status = null; u.bit = 0;
              if (u.isFoe) u.dotByAlly = -1;
            }
          }
        };

        let activeAlly = null;
        let activeFoe = null;
        let foeCursor = 0;

        // Live Xn() switching: runs on battle start AND whenever an ally OR enemy faints
        const syncActive = () => {
          if (!activeFoe || activeFoe.hp <= 0) {
            activeFoe = null;
            while (foeCursor < foes.length && foes[foeCursor].hp <= 0) foeCursor++;
            if (foeCursor < foes.length) activeFoe = foes[foeCursor];
          }
          if (activeAlly && activeAlly.hp <= 0) activeAlly = null;
          if (!activeFoe) return false;

          let hasAliveAlly = false;
          for (let i = 0; i < allies.length; i++) {
            if (allies[i].hp > 0) { hasAliveAlly = true; break; }
          }
          if (!hasAliveAlly) return false;

          if (!autoSwitch) {
            if (!activeAlly) {
              for (let i = 0; i < allies.length; i++) {
                if (allies[i].hp > 0) { activeAlly = allies[i]; break; }
              }
            }
            return Boolean(activeAlly && activeFoe);
          }

          // autoSwitch === true: re-evaluate every alive ally via live Oa + 0.1 stay-in hysteresis
          let bestA = null;
          let bestSc = -Infinity;
          const fi = activeFoe.fidx;
          for (let i = 0; i < allies.length; i++) {
            const a = allies[i];
            if (a.hp <= 0) continue;
            const sc = oaMatrix[a.uid][fi] + (a === activeAlly ? 0.1 : 0);
            if (sc > bestSc) { bestSc = sc; bestA = a; }
          }
          if (activeAlly && bestA !== activeAlly) {
            // Live switch-out clears confusion only; HP and primary status persist
            activeAlly.confused = 0;
          }
          activeAlly = bestA;
          return Boolean(activeAlly && activeFoe);
        };

        let turn = 0;
        let calmRounds = 0;
        let needSync = true;
        while (turn < 200) {
          if (needSync) {
            if (!syncActive()) break;
            needSync = false;
          }
          turn++;
          roundActive = false;
          const aSpe = activeAlly.st.spe * (activeAlly.status === "paralysis" ? 0.25 : 1);
          const fSpe = activeFoe.st.spe * (activeFoe.status === "paralysis" ? 0.25 : 1);
          const allyFirst = aSpe > fSpe || (aSpe === fSpe && rand() < 0.5);
          const first = allyFirst ? activeAlly : activeFoe;
          const second = allyFirst ? activeFoe : activeAlly;

          const runAction = (u, tgt) => {
            if (u.hp <= 0 || tgt.hp <= 0) return;
            const skip = preStatus(u);
            if (!skip && u.hp > 0) {
              const scale = u.isFoe ? dmgScale : 1;
              const leth = lethalMove(u, tgt, scale);
              const stMv = !leth ? pickStatusMove(u, tgt) : null;
              if (stMv && (bestMoveSingle(u, tgt).typeless || rand() < 0.30)) {
                if (rand() * 100 < stMv.chance * resistMult(tgt, stMv.status)) {
                  if (inflict(tgt, stMv.status, !u.isFoe ? u.uid : -1)) roundActive = true;
                }
              } else {
                if (doHit(u, tgt, leth, scale) > 0) roundActive = true;
              }
            }
            const tgtSide = tgt.isFoe ? foes : allies;
            let tgtSideAlive = tgt.hp > 0;
            if (!tgtSideAlive) {
              for (let i = 0; i < tgtSide.length; i++) {
                if (tgtSide[i].hp > 0) { tgtSideAlive = true; break; }
              }
            }
            if (tgtSideAlive) postStatus(u);
          };

          runAction(first, second);
          if (first.hp <= 0 || second.hp <= 0) {
            needSync = true;
            calmRounds = 0;
            continue;
          }
          runAction(second, first);
          if (first.hp <= 0 || second.hp <= 0) {
            needSync = true;
            calmRounds = 0;
            continue;
          }
          if (!roundActive) {
            if (++calmRounds > 8) break; // Live STALL_ROUNDS=8 => always player defeat in Elite League
          } else {
            calmRounds = 0;
          }
        }

        const kos = allies.filter(a => a.hp <= 0).length;
        let remHp = 0, maxHp = 0;
        for (let ai = 0; ai < allyCount; ai++) {
          remHp += Math.max(0, allies[ai].hp);
          maxHp += Math.max(1, allies[ai].st.hp);
        }
        const trainerHpPct = remHp / Math.max(1, maxHp);
        const wonTrainer = foes.every(f => f.hp <= 0);
        let foeHpFrac = 0;
        for (let fi = 0; fi < foes.length; fi++) foeHpFrac += Math.max(0, foes[fi].hp) / Math.max(1, foes[fi].st.hp);
        sumFoeHpLeft += foeHpFrac / foes.length;

        trainerTurns[ti] += turn;
        trainerKOs[ti] += kos;
        indepSumTurns += turn;
        indepSumKOs += kos;

        if (reachedThisTrainer) {
          seqSumTurns += turn;
          seqSumKOs += kos;
          totalPlayedTrainers++;
          playedHpPctSum += trainerHpPct;
          runSeqHpPctSum += trainerHpPct;
        }

        if (wonTrainer) {
          trainerWins[ti]++;
          totalTrainersWon++;
          if (clearedAll) {
            trainerCumWins[ti]++;
            seqCleared++;
          }
        } else {
          clearedAll = false;
        }
      }

      if (clearedAll) {
        fullWins++;
        winWeightedHpPctSum += runSeqHpPctSum / numTrainers;
      }
      sumSeqCleared += seqCleared;
    }

    const totalKOs = Number((seqSumKOs / nRuns).toFixed(1));
    const avgKOsPerTrainer = Number((indepSumKOs / (nRuns * numTrainers)).toFixed(1));
    let totalAllyDmg = 0;
    for (let i = 0; i < allyCount; i++) totalAllyDmg += allyDmg[i];
    const dmgShares = Array.from(allyDmg, (d) => (totalAllyDmg > 0 ? Number((d / totalAllyDmg).toFixed(4)) : 0));
    const dmgPcts = dmgShares.map((s) => Math.round(s * 100));
    const seqAvgTurns = Number((seqSumTurns / nRuns).toFixed(1));
    const indepAvgTurns = Number((indepSumTurns / nRuns).toFixed(1));
    const avgHpPct = Number(((winWeightedHpPctSum / nRuns) * 100).toFixed(1));
    const avgHpPctOnWins = fullWins > 0 ? Number(((winWeightedHpPctSum / fullWins) * 100).toFixed(1)) : 0;
    const avgHpPctPlayed = totalPlayedTrainers > 0 ? Number(((playedHpPctSum / totalPlayedTrainers) * 100).toFixed(1)) : 0;

    return {
      winRate: Math.round((fullWins / nRuns) * 100),
      exactWinRate: Number(((fullWins / nRuns) * 100).toFixed(2)),
      wins: fullWins,
      avgTurns: seqAvgTurns,
      seqAvgTurns,
      indepAvgTurns,
      avgKOs: totalKOs,
      avgKOsPerTrainer,
      totalKOs,
      avgTrainersCleared: Number((totalTrainersWon / nRuns).toFixed(2)),
      avgSeqCleared: Number((sumSeqCleared / nRuns).toFixed(2)),
      avgFoeHpLeft: Number((sumFoeHpLeft / (nRuns * numTrainers)).toFixed(4)),
      avgHpPct,
      avgHpPctOnWins,
      avgHpPctPlayed,
      dmgShares,
      dmgPcts,
      trainerWinRates: trainerWins.map((w, i) => {
        const indepRate = Math.round((w / nRuns) * 100);
        return {
          name: league.trainers[i].name,
          type: league.trainers[i].type,
          champion: league.trainers[i].champion,
          power: league.trainers[i].power,
          winRate: indepRate,
          condWinRate: indepRate,
          cumulativeWinRate: Math.round((trainerCumWins[i] / nRuns) * 100),
          avgKOs: Number((trainerKOs[i] / nRuns).toFixed(1)),
          avgTurns: Number((trainerTurns[i] / nRuns).toFixed(1)),
          reached: trainerReached[i],
          won: w
        };
      }),
      runs: nRuns,
      valid: true
    };
  }

  function optimizeLeagueSquad(regionKey, eliteTier, candidateSpecs, opts) {
    const league = LEAGUES[regionKey];
    const tier = Math.min(5, Math.max(0, Number(eliteTier) || 0));
    const isNight = Boolean(opts && opts.night);
    const simOpts = { autoSwitch: !(opts && opts.autoSwitch === false), night: isNight };
    const finalRuns = Math.max(20, Number(opts?.runs) || 50);
    const oneSpecies = !(opts && opts.oneSpecies === false);
    const maxLeg = opts && opts.maxLeg !== undefined ? opts.maxLeg : (settings.ELITE?.LEGENDS ?? 1);
    const baseLegal = opts && typeof opts.isLegal === "function" ? opts.isLegal : () => true;
    const isLegal = (team, cand) =>
      isLegalAddition(team, cand, { elite: true, maxLeg, allowDupSpecies: !oneSpecies }) &&
      baseLegal(team, cand);
    if (!league || !candidateSpecs?.length) return { squad: [], sim: null };

    // Build all enemy templates with live HP & damage multipliers
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const enemyUnits = [];
    let maxTrPower = 0;
    for (const tr of league.trainers) {
      if ((tr.power || 1) > maxTrPower) maxTrPower = tr.power || 1;
    }
    for (let ti = 0; ti < league.trainers.length; ti++) {
      const tr = league.trainers[ti];
      const teamIds = (isNight && tr.nightTeam) ? tr.nightTeam : tr.team;
      const effPow = tr.power || 1;
      const dmgScale = 1.3 * effPow;
      const gymHpMult = hpBoost * 1.3 * effPow * Math.pow(Math.max(1, 6 / teamIds.length), 0.7);
      const isHard = tr.champion || effPow >= maxTrPower * 0.85;
      const w = Math.pow(effPow, 2) * (tr.champion ? 2.0 : (isHard ? 1.35 : 1));
      for (const id of teamIds) {
        if (!TABLES.dex[id]) continue;
        enemyUnits.push({
          w, champ: tr.champion, isHard, ti, dmgScale,
          u: { id, level: 100, types: TABLES.dex[id].t, st: computeStats({ id, level: 100, rank: tier, shiny: false, hpMult: gymHpMult }), pool: buildMovePool(id, 100, null, isNight), status: null }
        });
      }
    }

    const scored = [];
    for (const sp of candidateSpecs) {
      if (!TABLES.dex[sp.id]) continue;
      const lv = Math.min(100, Math.max(1, sp.level || 100));
      const effShinyBonus = resolveShinyBonus(sp);
      const a = {
        id: sp.id, level: lv, rank: sp.rank || 0, eliteCap: tier, shiny: Boolean(sp.shiny), shinyBonus: effShinyBonus,
        hpMult: hpBoost, taste: sp.taste || null, tastePct: sp.tastePct || 0, tasteStat: sp.tasteStat || null,
        isNight, ban: sp.ban || null, types: TABLES.dex[sp.id].t,
        st: computeStats({ id: sp.id, level: lv, rank: sp.rank || 0, eliteCap: tier, shiny: Boolean(sp.shiny), shinyBonus: effShinyBonus, hpMult: hpBoost, taste: sp.taste || null, tastePct: sp.tastePct || 0, tasteStat: sp.tasteStat || null }),
        pool: buildMovePool(sp.id, lv, null, isNight, sp.ban), status: null
      };
      let total = 0, champTotal = 0, hardTotal = 0;
      const vsEnemy = new Float64Array(enemyUnits.length);
      for (let ei = 0; ei < enemyUnits.length; ei++) {
        const eu = enemyUnits[ei];
        const sc = leagueEvalScore(a, eu.u, eu.dmgScale);
        vsEnemy[ei] = sc;
        total += sc * eu.w;
        if (eu.champ) champTotal += sc * eu.w;
        if (eu.isHard) hardTotal += sc * eu.w;
      }
      scored.push({
        spec: sp,
        total,
        champTotal,
        hardTotal,
        vsEnemy,
        types: a.types,
        isLeg: Boolean(TABLES.dex[sp.id]?.l),
        isMega: isMegaId(sp.id)
      });
    }
    if (!scored.length) return { squad: [], sim: null };

    const canAdd = (chosen, legCnt, item) => {
      if (item.isLeg && legCnt >= maxLeg) return false;
      return isLegal(chosen.map(x => x.spec), item.spec);
    };

    const fillLegal = (ordered, initTeam) => {
      const chosen = initTeam ? initTeam.slice() : [];
      let legCnt = chosen.filter(x => x.isLeg).length;
      for (const item of ordered) {
        if (chosen.length >= 6) break;
        if (chosen.includes(item)) continue;
        if (!canAdd(chosen, legCnt, item)) continue;
        chosen.push(item);
        if (item.isLeg) legCnt++;
      }
      return chosen;
    };

    // Greedy submodular team-coverage builder: models autoSwitch picking best counter per enemy
    const buildCoverageTeam = (pool, initTeam, hardOnly) => {
      const chosen = initTeam ? initTeam.slice() : [];
      let legCnt = chosen.filter(x => x.isLeg).length;
      const curBest = new Float64Array(enemyUnits.length);
      curBest.fill(-6);
      for (const m of chosen) {
        for (let ei = 0; ei < enemyUnits.length; ei++) {
          if (m.vsEnemy[ei] > curBest[ei]) curBest[ei] = m.vsEnemy[ei];
        }
      }
      while (chosen.length < 6) {
        let bestItem = null;
        let bestGain = -Infinity;
        for (let i = 0; i < pool.length; i++) {
          const item = pool[i];
          if (chosen.includes(item)) continue;
          if (!canAdd(chosen, legCnt, item)) continue;
          let gain = 0;
          for (let ei = 0; ei < enemyUnits.length; ei++) {
            const eu = enemyUnits[ei];
            const w = hardOnly ? (eu.isHard ? eu.w * 2 : eu.w * 0.2) : eu.w;
            const v = item.vsEnemy[ei];
            if (v > curBest[ei]) {
              // Prioritize flipping losing/close matchups (< 1.5) over overkilling already-won matchups
              const before = Math.min(2.2, curBest[ei]);
              const after = Math.min(2.2, v);
              gain += w * ((after - before) * 1.4 + (v - curBest[ei]) * 0.25);
            } else {
              // Small backup value so team isn't fragile to crits/misses
              gain += w * Math.max(0, v + 0.5) * 0.04;
            }
          }
          if (gain > bestGain) { bestGain = gain; bestItem = item; }
        }
        if (!bestItem) break;
        chosen.push(bestItem);
        if (bestItem.isLeg) legCnt++;
        for (let ei = 0; ei < enemyUnits.length; ei++) {
          if (bestItem.vsEnemy[ei] > curBest[ei]) curBest[ei] = bestItem.vsEnemy[ei];
        }
      }
      return chosen;
    };

    const byTotal = scored.slice().sort((a, b) => b.total - a.total);
    const byChamp = scored.slice().sort((a, b) => (b.total * 0.35 + b.hardTotal * 0.65 + b.champTotal * 1.5) - (a.total * 0.35 + a.hardTotal * 0.65 + a.champTotal * 1.5));
    const noLegMegaPool = byChamp.filter(x => !(x.isMega && x.isLeg));
    const nonLegMegas = byChamp.filter(x => x.isMega && !x.isLeg);
    const nonMegaLegs = byChamp.filter(x => !x.isMega && x.isLeg);

    // Smooth tie-breaking objective: full winRate > avgTrainersCleared > -avgFoeHpLeft > -avgKOsPerTrainer > -avgTurns
    const leagueObj = (s) => {
      if (!s) return -1e12;
      return s.exactWinRate * 100000 + s.avgTrainersCleared * 1000 + (1 - s.avgFoeHpLeft) * 100 - s.avgKOsPerTrainer * 2 - s.avgTurns * 0.01;
    };

    const seedMap = new Map();
    const addSeed = (team) => {
      if (!team || !team.length) return;
      const key = team.map(x => String(x.spec.uid ?? x.spec._instanceKey ?? `${x.spec.shiny ? "s:" : "n:"}${x.spec.id}`)).slice().sort().join(",");
      if (!seedMap.has(key)) seedMap.set(key, team);
    };

    // 1) Unrestricted seeds (can include Primal/Leg-Mega if it truly wins)
    addSeed(fillLegal(byTotal));
    addSeed(fillLegal(byChamp));
    addSeed(buildCoverageTeam(byChamp, null, true));

    // 2) Explicit (non-legend Mega + non-Mega Legend) seeds to prevent Primal double-slot lock-in
    addSeed(fillLegal(noLegMegaPool));
    addSeed(buildCoverageTeam(noLegMegaPool, null, true));
    if (maxLeg >= 1 && nonLegMegas.length && nonMegaLegs.length) {
      const topM = nonLegMegas.slice(0, 3);
      const topL = nonMegaLegs.slice(0, 3);
      const pairCands = [];
      for (const m of topM) {
        for (const l of topL) {
          if (!isLegal([m.spec], l.spec)) continue;
          const team = buildCoverageTeam(noLegMegaPool, [m, l], true);
          // Score team coverage quickly to pick top 3 distinct (non-leg Mega + non-Mega Leg) pairs
          let cov = 0;
          for (let ei = 0; ei < enemyUnits.length; ei++) {
            let bestV = -6;
            for (const x of team) if (x.vsEnemy[ei] > bestV) bestV = x.vsEnemy[ei];
            cov += enemyUnits[ei].w * Math.min(2.5, bestV);
          }
          pairCands.push({ team, cov });
        }
      }
      pairCands.sort((a, b) => b.cov - a.cov);
      for (let i = 0; i < Math.min(3, pairCands.length); i++) addSeed(pairCands[i].team);
    }

    const seeds = Array.from(seedMap.values());
    let bestTeam = seeds[0];
    let bestSim = simulateLeagueSquad(regionKey, tier, bestTeam.map(x => x.spec), 20, simOpts);
    let bestObj = leagueObj(bestSim);

    for (let i = 1; i < seeds.length; i++) {
      const sim = simulateLeagueSquad(regionKey, tier, seeds[i].map(x => x.spec), 20, simOpts);
      const obj = leagueObj(sim);
      if (obj > bestObj) {
        bestTeam = seeds[i];
        bestSim = sim;
        bestObj = obj;
      }
    }

    // Expanded diverse swap bench (~26-30 candidates: top overall, top champ, per-enemy counters, Megas, Legs, diverse types)
    if (bestTeam.length === 6 && scored.length > 6 && (bestSim.winRate < 100 || bestSim.avgKOsPerTrainer > 1.2)) {
      const benchSet = new Set();
      const bench = [];
      const pushBench = (item) => {
        if (!item || benchSet.has(item.spec)) return;
        benchSet.add(item.spec);
        bench.push(item);
      };

      for (let i = 0; i < Math.min(8, byTotal.length); i++) pushBench(byTotal[i]);
      for (let i = 0; i < Math.min(8, byChamp.length); i++) pushBench(byChamp[i]);
      for (let i = 0; i < Math.min(4, nonLegMegas.length); i++) pushBench(nonLegMegas[i]);
      for (let i = 0; i < Math.min(4, nonMegaLegs.length); i++) pushBench(nonMegaLegs[i]);

      // Add top 2 direct counters for every enemy on Champion / hardest trainers
      for (let ei = 0; ei < enemyUnits.length; ei++) {
        if (!enemyUnits[ei].isHard) continue;
        let b1 = null, b2 = null, s1 = -Infinity, s2 = -Infinity;
        for (let ci = 0; ci < scored.length; ci++) {
          const item = scored[ci];
          if (item.isMega && item.isLeg) continue;
          const v = item.vsEnemy[ei];
          if (v > s1) { s2 = s1; b2 = b1; s1 = v; b1 = item; }
          else if (v > s2) { s2 = v; b2 = item; }
        }
        pushBench(b1);
        if (bench.length < 30) pushBench(b2);
      }

      // Fill diverse primary types up to 30 bench candidates
      const typeSeen = new Set(bench.map(x => x.types[0]));
      for (let i = 0; i < byChamp.length && bench.length < 30; i++) {
        const it = byChamp[i];
        if (!typeSeen.has(it.types[0])) {
          typeSeen.add(it.types[0]);
          pushBench(it);
        }
      }

      const inTeam = new Set(bestTeam.map(x => x.spec));
      const maxPasses = bestSim.winRate < 98 ? 2 : 1;
      for (let pass = 0; pass < maxPasses; pass++) {
        let improved = false;
        for (let slot = 0; slot < 6; slot++) {
          const cur = bestTeam[slot];
          const others = bestTeam.filter((_, j) => j !== slot);
          const otherLegs = others.filter(x => x.isLeg).length;
          let swapItem = null;
          for (let bi = 0; bi < bench.length; bi++) {
            const cand = bench[bi];
            if (inTeam.has(cand.spec)) continue;
            if (cand.isLeg && otherLegs >= maxLeg) continue;
            if (!isLegal(others.map(x => x.spec), cand.spec)) continue;
            const trial = others.concat([cand]);
            const probe = simulateLeagueSquad(regionKey, tier, trial.map(x => x.spec), 15, simOpts);
            if (leagueObj(probe) > bestObj + 0.5) {
              const conf = simulateLeagueSquad(regionKey, tier, trial.map(x => x.spec), 40, simOpts);
              const confObj = leagueObj(conf);
              if (confObj > bestObj + 0.5) {
                bestSim = conf;
                bestObj = confObj;
                swapItem = cand;
              }
            }
          }
          if (swapItem) {
            inTeam.delete(cur.spec);
            bestTeam[slot] = swapItem;
            inTeam.add(swapItem.spec);
            improved = true;
          }
        }
        if (!improved || (bestSim.winRate >= 100 && bestSim.avgKOsPerTrainer <= 0.8)) break;
      }
    }

    const finalSim = simulateLeagueSquad(regionKey, tier, bestTeam.map(x => x.spec), finalRuns, simOpts);
    return { squad: bestTeam.map(x => x.spec), sim: finalSim };
  }

  // =========================================================
  // Underground simulator — exact v0.6.40 parameters (8 bands, 18 items, separate g guard weights).
  // =========================================================
  const UG = settings.UNDERGROUND;
  const UG_START_BONUS = UG.START_BONUS;
  // Match the guide's hideout pool at the same dex caps as galleries.
  const hideout = TABLES.underground.themes.hideout;
  for (const [cap, pool] of Object.entries(hideout.wildByCap)) {
    if (+cap >= 251) hideout.wildByCap[cap] = pool.filter(id => id !== 137);
  }
  const UG_WALL_FROM = UG.WALL_FROM;
  const UG_LOOT_V0640 = {
    PAST: ["cheri-berry", "pinap-berry", "lansat-berry", "golden-razz-berry", "nanab-berry", "enigma-berry", "bluk-berry", "starf-berry"],
    BANDS: [1, 25, 50, 75, 100, 150, 200, 250],
    MONEY: [150, 300, 450, 600, 800, 1000, 1000, 1000],
    FIGHT: [100, 150, 200, 250, 300, 350, 350, 350],
    SHARDS: [1, 1, 1, 1, 2, 2, 2, 2],
    GUARD_SHARDS: [1, 1, 1, 1, 2, 3, 3, 3],
    GUARD_MULT: 3,
    WALL_ROLLS: 2,
    GUARD_ROLLS: 2,
    PLATE_THEME: 4,
    ITEMS: [
      { id: "money", kind: "money", guard: true, w: [806, 774.8, 743.4, 720.55, 673.3, 636.8, 636.8, 636.8], g: [2, 3.2, 4.4, 3.68, 6.7, 6.55, 6.55, 6.55] },
      { id: "shards", kind: "shards", w: [20, 20, 20, 20, 20, 20, 20, 20] },
      { id: "rare-candy", kind: "item", guard: true, w: [2.1, 2.2, 6.8, 6.7, 13.9, 13.9, 13.9, 13.9], g: [2.3, 2.5, 8, 7.9, 17, 16.9, 16.9, 16.9] },
      { id: "exp-candy-s", kind: "item", guard: true, w: [31.9, 16.5, 5.6, 0, 0, 0, 0, 0], g: [34.9, 19, 6.6, 0, 0, 0, 0, 0] },
      { id: "exp-candy-m", kind: "item", guard: true, w: [0, 16.5, 16.9, 11.2, 5.8, 0, 0, 0], g: [0, 19, 19.9, 13.1, 7.1, 0, 0, 0] },
      { id: "exp-candy-xl", kind: "item", guard: true, w: [0, 0, 11.3, 16.8, 17.4, 17.4, 17.4, 17.4], g: [0, 0, 13.3, 19.6, 21.3, 21.2, 21.2, 21.2] },
      { id: "exp-candy-big", kind: "item", guard: true, w: [0, 0, 0, 0, 11.6, 17.4, 17.4, 17.4], g: [0, 0, 0, 0, 14.2, 21.2, 21.2, 21.2] },
      { id: "stone", kind: "item", guard: true, w: [3, 3, 1.5, 1.5, 0.5, 0.5, 0.5, 0.5] },
      { id: "stone2", kind: "item", guard: true, w: [0, 2, 2, 2, 0.7, 0.7, 0.7, 0.7] },
      { id: "evo-item", kind: "item", guard: true, w: [0, 0, 0.25, 0.75, 1, 1, 1, 1] },
      { id: "evo-item-sinnoh", kind: "item", guard: true, w: [0, 0.3, 1.4, 2.6, 3, 3, 3, 3] },
      { id: "geode0", kind: "geode", tier: 0, guard: true, w: [3.2, 2.8, 2, 2, 1, 1, 1, 1], g: [3.87, 3.56, 2.62, 2.43, 1.36, 1.27, 1.27, 1.27] },
      { id: "geode1", kind: "geode", tier: 1, guard: true, w: [0.6, 2, 2.8, 3.2, 2.8, 2.8, 2.8, 2.8], g: [0.73, 2.54, 3.67, 3.89, 3.81, 3.56, 3.55, 3.55] },
      { id: "geode2", kind: "geode", tier: 2, guard: true, w: [0, 0, 1, 1.6, 2.8, 3.4, 3.4, 3.4], g: [0, 0, 1.31, 1.95, 3.81, 4.33, 4.31, 4.31] },
      { id: "geode3", kind: "geode", tier: 3, guard: true, w: [0, 0, 0, 0, 0.9, 2.4, 2.4, 2.4], g: [0, 0, 0, 0, 1.22, 3.06, 3.04, 3.04] },
      { id: "geode4", kind: "geode", tier: 4, guard: true, w: [0, 0, 0, 0, 0, 0.1, 0.3, 0.45], g: [0, 0, 0, 0, 0, 0.13, 0.38, 0.57] },
      { id: "fossil", kind: "fossil", guard: true, w: [0, 0, 0, 2, 3, 4, 4, 4] },
      { id: "plate", kind: "plate", guard: true, w: [0, 0.15, 0.6, 0.6, 1.2, 1.2, 1.2, 1.2] }
    ]
  };
  const UG_LOOT_SRC = (UG?.LOOT?.BANDS?.length >= 8 && Array.isArray(UG.LOOT.ITEMS) && UG.LOOT.ITEMS.some((x) => Array.isArray(x.g)))
    ? UG.LOOT
    : UG_LOOT_V0640;
  const UG_LOOT = { ...UG_LOOT_SRC, GEODE_UP: UG.GEODE_UP, MEGA_STONE_RATE: UG.MEGA_STONES.RATE };

  const REGION_DEX_CAPS = [
    ["kalos", 721],
    ["unova", 649],
    ["sinnoh", 493],
    ["hoenn", 386],
    ["johto", 251],
    ["kanto", 151]
  ];

  function ugMaxWildDex(opts) {
    if (opts && opts.maxWildDex != null) {
      return Math.max(151, Math.min(721, Math.floor(Number(opts.maxWildDex) || 721)));
    }
    if (opts && opts.doneRegions) {
      const dr = opts.doneRegions;
      const has = Array.isArray(dr)
        ? (k) => dr.includes(k)
        : (dr instanceof Set ? (k) => dr.has(k) : (k) => Boolean(dr[k]));
      let best = 151;
      for (let i = 0; i < REGION_DEX_CAPS.length; i++) {
        const [rk, cap] = REGION_DEX_CAPS[i];
        if (has(rk) && cap > best) best = cap;
      }
      return best;
    }
    return 721;
  }

  const UG_THEMES = ["flooded", "volcanic", "crystal", "shadowy", "ancient", "tunnels", "lush", "industrial", "frozen", "ossuary", "hideout", "meteor"];
  const UG_THEME_ALIASES = { dark: "shadowy", galleries: "tunnels" };
  // Verified against live v0.6.40 underground_live.js R(bay)/za(): concurrent bays strictly require distinct themes.
  const UG_ALLOW_DUP_THEMES = false;

  function normalizeUndergroundTheme(themeKey) {
    if (!themeKey || typeof themeKey !== "string") return null;
    const raw = themeKey.trim().toLowerCase();
    const mapped = UG_THEME_ALIASES[raw] || raw;
    return (TABLES.underground && TABLES.underground.themes && TABLES.underground.themes[mapped]) ? mapped : null;
  }

  function ugThemePool(themeKey, opts) {
    const ug = TABLES.underground;
    const canon = normalizeUndergroundTheme(themeKey);
    const th = canon && ug && ug.themes && ug.themes[canon];
    if (!th) return null;
    const cap = ugMaxWildDex(opts);
    let wild = th.wild;
    if (th.wildByCap) {
      if (th.wildByCap[cap]) {
        wild = th.wildByCap[cap];
      } else {
        const caps = [151, 251, 386, 493, 649, 721];
        let pickedCap = 151;
        for (let i = 0; i < caps.length; i++) {
          if (caps[i] <= cap) pickedCap = caps[i];
        }
        wild = th.wildByCap[pickedCap] || th.wild.filter((id) => id <= cap);
      }
    } else if (cap < 721) {
      wild = th.wild.filter((id) => id <= cap);
    }
    const guard = th.guard && th.guard.length ? th.guard : wild;
    return {
      types: th.types,
      wild: wild && wild.length ? wild : guard,
      guard,
      maxWildDex: cap
    };
  }

  function ugBand(floor) {
    const bands = UG_LOOT.BANDS;
    let b = 0;
    for (let i = 0; i < bands.length; i++) if (floor >= bands[i]) b = i;
    return b;
  }

  function ugGeodeShardValues() {
    const gp = TABLES.underground?.gemPrice || settings.UNDERGROUND?.GEM_PRICE || [100, 170, 340, 1000];
    const gu = UG_LOOT.GEODE_UP;
    // Live It(): chained loop `for (; bn < 3 && zs(bn) < GEODE_UP[bn]; ) bn++;`
    const v3 = gp[3];
    const v2 = gp[2] * (1 - gu[2]) + v3 * gu[2];
    const v1 = gp[1] * (1 - gu[1]) + v2 * gu[1];
    const v0 = gp[0] * (1 - gu[0]) + v1 * gu[0];
    return [v0, v1, v2, v3, 0]; // Supreme gems cannot be bought with shards.
  }

  // Live Ma(): Mega Stone pity RATE=0.1, PITY={FROM:10, STEP:0.025} -> p(zs) = min(1, 0.1 + max(0, zs + 2 - 10) * 0.025)
  function ugMegaStoneRateAt(dry) {
    const ms = settings.UNDERGROUND?.MEGA_STONES;
    const base = ms?.RATE ?? UG_LOOT.MEGA_STONE_RATE;
    const from = ms?.PITY?.FROM ?? 10;
    const step = ms?.PITY?.STEP ?? 0.025;
    return Math.min(1, base + Math.max(0, dry + 2 - from) * step);
  }

  function expectedMegaStoneChance(g4, stoneDry) {
    if (g4 <= 0) return 0;
    const n = Math.floor(g4);
    const rem = g4 - n;
    let noDrop = 1;
    for (let k = 0; k < n; k++) {
      noDrop *= 1 - ugMegaStoneRateAt(stoneDry + k);
      if (noDrop <= 0) return 1;
    }
    if (rem > 0) {
      noDrop *= Math.pow(1 - ugMegaStoneRateAt(stoneDry + n), rem);
    }
    return 1 - noDrop;
  }

  // Live Q(): "plate" stays in Ra() weight pool whenever arceusUnlocked is true, but bn = Ve() pops 1 plate per hit and yields null once depleted
  function expectedDepletedPlates(rawPlates, remainingPlates) {
    if (rawPlates <= 0 || remainingPlates <= 0) return 0;
    if (remainingPlates >= 17 && rawPlates <= 3) return rawPlates;
    const cap = Math.min(17, remainingPlates);
    let term = Math.exp(-rawPlates);
    let shortfall = 0;
    for (let k = 0; k < cap; k++) {
      shortfall += (cap - k) * term;
      term *= rawPlates / (k + 1);
    }
    return Math.max(0, Math.min(cap, cap - shortfall));
  }

  const UG_LOOT_ITEM_KEYS = [
    "rareCandy", "expCandyS", "expCandyM", "expCandyXL", "expCandyBig",
    "stone", "stone2", "evoItem", "evoItemSinnoh", "berry", "berry2", "starfBerry"
  ];
  const UG_LOOT_ITEM_ID_TO_SLOT = {
    "rare-candy": 12,
    "exp-candy-s": 13,
    "exp-candy-m": 14,
    "exp-candy-xl": 15,
    "exp-candy-big": 16,
    "stone": 17,
    "stone2": 18,
    "evo-item": 19,
    "evo-item-sinnoh": 20,
    "berry": 21,
    "berry2": 22,
    "starf-berry": 23
  };
  const UG_LOOT_STRIDE = 24;
  const UG_LOOT_PREFIX_CACHE = new Map();

  function ugItemWeight(it, b, isGuard) {
    return ((isGuard && it.g) ? it.g[b] : it.w[b]) || 0;
  }

  function getUgLootPrefix(megaUnlocked, arceusUnlocked, guardEvery) {
    const key = ((megaUnlocked ? 1 : 0) | (arceusUnlocked ? 2 : 0)) + (guardEvery << 2);
    let table = UG_LOOT_PREFIX_CACHE.get(key);
    if (table) return table;
    const numBands = UG_LOOT.BANDS.length;
    const activeItems = [];
    for (let i = 0; i < UG_LOOT.ITEMS.length; i++) {
      const it = UG_LOOT.ITEMS[i];
      if (it.kind === "geode" && it.tier === 4 && !megaUnlocked) continue;
      if (it.kind === "plate" && !arceusUnlocked) continue;
      activeItems.push(it);
    }
    const wallDenom = new Float64Array(numBands);
    const guardDenom = new Float64Array(numBands);
    for (let b = 0; b < numBands; b++) {
      for (let i = 0; i < activeItems.length; i++) {
        const it = activeItems[i];
        const ww = ugItemWeight(it, b, false);
        if (ww > 0) wallDenom[b] += ww;
        if (it.guard) {
          const gw = ugItemWeight(it, b, true);
          if (gw > 0) guardDenom[b] += gw;
        }
      }
    }
    // Precompute per-band wall & guard unit vectors (before mult / rollMult scaling)
    const wallBand = new Float64Array(numBands * UG_LOOT_STRIDE);
    const guardBand = new Float64Array(numBands * UG_LOOT_STRIDE);
    const fillBand = (dst, b, isGuard, expectedDraws) => {
      const denom = isGuard ? guardDenom[b] : wallDenom[b];
      if (!denom || !expectedDraws) return;
      const gMult = isGuard ? UG_LOOT.GUARD_MULT : 1;
      const off = b * UG_LOOT_STRIDE;
      for (let i = 0; i < activeItems.length; i++) {
        const it = activeItems[i];
        if (isGuard && !it.guard) continue;
        const w = ugItemWeight(it, b, isGuard);
        if (w <= 0) continue;
        const expCount = expectedDraws * (w / denom);
        if (it.kind === "money") {
          dst[off + 1] += expCount * UG_LOOT.MONEY[b] * gMult;
        } else if (it.kind === "shards") {
          dst[off + 3] += expCount * UG_LOOT.SHARDS[b] * gMult;
        } else if (it.kind === "geode") {
          dst[off + 5 + it.tier] += expCount;
        } else if (it.kind === "fossil") {
          dst[off + 10] += expCount;
        } else if (it.kind === "plate") {
          dst[off + 11] += expCount;
        } else if (it.kind === "item") {
          const slot = UG_LOOT_ITEM_ID_TO_SLOT[it.id];
          if (slot !== undefined) dst[off + slot] += expCount;
        }
      }
    };
    for (let b = 0; b < numBands; b++) {
      const off = b * UG_LOOT_STRIDE;
      wallBand[off + 0] = UG_LOOT.FIGHT[b];
      fillBand(wallBand, b, false, UG_LOOT.WALL_ROLLS);
      guardBand[off + 2] = UG_LOOT.GUARD_SHARDS[b];
      guardBand[off + 4] = 1;
      fillBand(guardBand, b, true, UG_LOOT.GUARD_ROLLS);
    }

    const maxFloors = UG.FLOORS || 1000;
    table = new Float64Array((maxFloors + 1) * UG_LOOT_STRIDE);
    for (let f = 1; f <= maxFloors; f++) {
      const b = ugBand(f);
      const isG = guardEvery && f % guardEvery === 0;
      const prevOff = (f - 1) * UG_LOOT_STRIDE;
      const curOff = f * UG_LOOT_STRIDE;
      const wbOff = b * UG_LOOT_STRIDE;
      if (isG) {
        for (let s = 0; s < UG_LOOT_STRIDE; s++) {
          table[curOff + s] = table[prevOff + s] + wallBand[wbOff + s] + guardBand[wbOff + s];
        }
      } else {
        for (let s = 0; s < UG_LOOT_STRIDE; s++) {
          table[curOff + s] = table[prevOff + s] + wallBand[wbOff + s];
        }
      }
    }
    UG_LOOT_PREFIX_CACHE.set(key, table);
    return table;
  }

  function ugExpectedLoot(floors, fromFloor, opts) {
    const startF = Math.max(1, Math.floor(Number(fromFloor) || 1));
    const maxF = Math.min(UG.FLOORS, Math.floor(Number(floors) || 0));
    const megaUnlocked = opts?.megaUnlocked !== false;
    const kalosDone = opts?.kalosDone !== undefined ? Boolean(opts.kalosDone) : megaUnlocked;
    const remainingMegaStones = (opts?.remainingMegaStones !== undefined && opts?.remainingMegaStones !== null)
      ? Math.max(0, Math.floor(Number(opts.remainingMegaStones) || 0))
      : 6;
    const stoneDry = Math.max(0, Math.floor(Number(opts?.stoneDry) || 0));
    const arceusUnlocked = opts?.arceusUnlocked !== false;
    const remainingPlates = (opts?.remainingPlates !== undefined && opts?.remainingPlates !== null)
      ? Math.max(0, Math.min(17, Math.floor(Number(opts.remainingPlates) || 0)))
      : 17;
    const lootMultCfg = settings.UNDERGROUND?.LOOT_MULT ?? 1.2;
    const startBonus = UG_START_BONUS[startF] || 1;
    const mult = startBonus * lootMultCfg;
    // Live Ge(): `for (let Rt = 0; Rt < (Sa() < tn - 1 ? 2 : 1); Rt++)`
    const rollMult = Math.min(2, Math.max(1, mult));
    const geodeVal = ugGeodeShardValues();

    if (maxF < startF) {
      return {
        fromFloor: startF,
        toFloor: maxF,
        floorsCleared: 0,
        guards: 0,
        mult,
        rollMult,
        startBonus,
        money: 0,
        fightMoney: 0,
        wallMoney: 0,
        directShards: 0,
        geodeShardEq: 0,
        shardEq: 0,
        geodes: [0, 0, 0, 0, 0],
        fossils: 0,
        plates: 0,
        megaStoneChance: 0,
        items: {
          rareCandy: 0, expCandyS: 0, expCandyM: 0, expCandyXL: 0, expCandyBig: 0,
          stone: 0, stone2: 0, evoItem: 0, evoItemSinnoh: 0, berry: 0, berry2: 0, starfBerry: 0
        }
      };
    }

    const guardEvery = settings.UNDERGROUND?.GUARD_EVERY ?? 10;
    const prefix = getUgLootPrefix(megaUnlocked, arceusUnlocked, guardEvery);
    const o1 = maxF * UG_LOOT_STRIDE;
    const o0 = (startF - 1) * UG_LOOT_STRIDE;

    const fightMoney = (prefix[o1] - prefix[o0]) * mult;
    const wallMoney = (prefix[o1 + 1] - prefix[o0 + 1]) * rollMult;
    const directShards = (prefix[o1 + 2] - prefix[o0 + 2]) * mult + (prefix[o1 + 3] - prefix[o0 + 3]) * rollMult;
    const guards = Math.round(prefix[o1 + 4] - prefix[o0 + 4]);
    const g0 = (prefix[o1 + 5] - prefix[o0 + 5]) * rollMult;
    const g1 = (prefix[o1 + 6] - prefix[o0 + 6]) * rollMult;
    const g2 = (prefix[o1 + 7] - prefix[o0 + 7]) * rollMult;
    const g3 = (prefix[o1 + 8] - prefix[o0 + 8]) * rollMult;
    const g4 = (prefix[o1 + 9] - prefix[o0 + 9]) * rollMult;
    const fossils = (prefix[o1 + 10] - prefix[o0 + 10]) * rollMult;
    const plates = (prefix[o1 + 11] - prefix[o0 + 11]) * rollMult;

    const geodeShardEq = g0 * geodeVal[0] + g1 * geodeVal[1] + g2 * geodeVal[2] + g3 * geodeVal[3];
    const effectivePlates = expectedDepletedPlates(plates, remainingPlates);
    const megaStoneChance = (megaUnlocked && kalosDone && remainingMegaStones > 0 && g4 > 0)
      ? expectedMegaStoneChance(g4, stoneDry)
      : 0;

    return {
      fromFloor: startF,
      toFloor: maxF,
      floorsCleared: maxF - startF + 1,
      guards,
      mult,
      rollMult,
      startBonus,
      money: Math.round(fightMoney + wallMoney),
      fightMoney: Math.round(fightMoney),
      wallMoney: Math.round(wallMoney),
      directShards: Math.round(directShards * 10) / 10,
      geodeShardEq: Math.round(geodeShardEq),
      shardEq: Math.round(directShards + geodeShardEq),
      geodes: [
        Math.round(g0 * 100) / 100,
        Math.round(g1 * 100) / 100,
        Math.round(g2 * 100) / 100,
        Math.round(g3 * 100) / 100,
        Math.round(g4 * 100) / 100
      ],
      fossils: Math.round(fossils * 100) / 100,
      plates: Math.round(effectivePlates * 100) / 100,
      megaStoneChance: Math.round(megaStoneChance * 1000) / 1000,
      items: {
        rareCandy: Math.round((prefix[o1 + 12] - prefix[o0 + 12]) * rollMult * 100) / 100,
        expCandyS: Math.round((prefix[o1 + 13] - prefix[o0 + 13]) * rollMult * 100) / 100,
        expCandyM: Math.round((prefix[o1 + 14] - prefix[o0 + 14]) * rollMult * 100) / 100,
        expCandyXL: Math.round((prefix[o1 + 15] - prefix[o0 + 15]) * rollMult * 100) / 100,
        expCandyBig: Math.round((prefix[o1 + 16] - prefix[o0 + 16]) * rollMult * 100) / 100,
        stone: Math.round((prefix[o1 + 17] - prefix[o0 + 17]) * rollMult * 100) / 100,
        stone2: Math.round((prefix[o1 + 18] - prefix[o0 + 18]) * rollMult * 100) / 100,
        evoItem: Math.round((prefix[o1 + 19] - prefix[o0 + 19]) * rollMult * 100) / 100,
        evoItemSinnoh: Math.round((prefix[o1 + 20] - prefix[o0 + 20]) * rollMult * 100) / 100,
        berry: Math.round((prefix[o1 + 21] - prefix[o0 + 21]) * rollMult * 100) / 100,
        berry2: Math.round((prefix[o1 + 22] - prefix[o0 + 22]) * rollMult * 100) / 100,
        starfBerry: Math.round((prefix[o1 + 23] - prefix[o0 + 23]) * rollMult * 100) / 100
      }
    };
  }

  function ugExpectedShards(floors, fromFloor, megaUnlocked, opts) {
    return ugExpectedLoot(floors, fromFloor, { ...(opts || {}), megaUnlocked }).shardEq;
  }

  const UG_FLOOR_LV = new Uint8Array((UG.FLOORS || 1000) + 1);
  for (let f = 1; f < UG_FLOOR_LV.length; f++) {
    UG_FLOOR_LV[f] = Math.min(100, Math.round(UG.LV0 + (f - 1) * UG.STEP));
  }

  function ugFoeLevel(floor) {
    return (floor >= 1 && floor < UG_FLOOR_LV.length && (floor | 0) === floor)
      ? UG_FLOOR_LV[floor]
      : Math.min(100, Math.round(UG.LV0 + (floor - 1) * UG.STEP));
  }

  function ugStatMult(floor) {
    // Live client (v0.6.292): FOE_RANKS ({FROM:100, EVERY:50, AFTER:0.01}) takes precedence over legacy OVER (0.007).
    const ug = settings.UNDERGROUND || {};
    const fr = ug.FOE_RANKS || { FROM: 100, EVERY: 50, AFTER: 0.01 };
    const rankMax = ug.RANK_MAX ?? 5;
    return 1 + Math.max(0, floor - (fr.FROM + rankMax * fr.EVERY)) * (fr.AFTER ?? 0.01);
  }

  function ugFoeRank(floor, isGuard, rand) {
    const { FROM, EVERY } = UG.FOE_RANKS;
    if (floor < FROM) return 0;
    const x = (floor - FROM) / EVERY;
    if (x >= UG.RANK_MAX) return UG.RANK_MAX;
    const high = Math.floor(x) + 1;
    if (isGuard) return high;
    const low = high - 1;
    const p = x % 1;
    return (p >= 1 || low === high || rand() < p) ? high : low;
  }

  const UG_STATUS_RESIST_ON = { sleep: true, freeze: true, paralysis: true };
  const UG_SR_POW = [1, 0.6, 0.36, 0.25];
  const UG_FOE_DMG_SCALE = settings.combat?.ENEMY_DAMAGE?.trainer ?? 0.9;

  // Live Adventure tt(): (c.sr ||= {})[w.uid] is a single counter shared across sleep/freeze/paralysis per battle node
  function ugStatusResist(target, status) {
    if (!UG_STATUS_RESIST_ON[status]) return 1;
    const n = target.battleSr || 0;
    return n < 3 ? UG_SR_POW[n] : 0.25;
  }
  function ugInflictStatus(target, rawStatus, rand, srcAllyIdx = -1) {
    const status = rawStatus === "tri" ? TRI_STATUSES[Math.floor(rand() * 3)] : rawStatus;
    if (!canGetStatus(target, status)) return false;
    if (status === "confusion") {
      target.confused = 2 + Math.floor(rand() * 4);
      return true;
    }
    target.status = status;
    target.bit = 0;
    target.sleep = status === "sleep" ? 1 + Math.floor(rand() * 3) : 0;
    if (target.isFoe) {
      target.dotByAlly = (status === "burn" || status === "poison") && srcAllyIdx >= 0 ? srcAllyIdx : -1;
    }
    if (UG_STATUS_RESIST_ON[status]) {
      target.battleSr = (target.battleSr || 0) + 1;
    }
    return true;
  }
  function ugPickStatusMove(att, def) {
    const sts = att.pool.sts;
    if (!sts || !sts.length) return null;
    if (def.status && def.confused) return null;
    const dt0 = def.t0 !== undefined ? def.t0 : -2;
    const dt1 = def.t1;
    for (let i = sts.length - 1; i >= 0; i--) {
      const sm = sts[i];
      if (!canGetStatus(def, sm.status)) continue;
      const eff = (dt0 >= 0 && sm.ti >= 0)
        ? (dt1 >= 0 ? TYPE_MAT[sm.ti * TYPE_COUNT + dt0] * TYPE_MAT[sm.ti * TYPE_COUNT + dt1] : TYPE_MAT[sm.ti * TYPE_COUNT + dt0])
        : typeEff(sm.t, def.types);
      if (eff === 0) continue;
      return sm;
    }
    return null;
  }

  function ugScanMoves(att, def, dmgScale, cache) {
    const effAtt = att.id === 132 ? resolveAttacker(att, def) : att;
    const dmg = effAtt.pool.dmg;
    const defTypes = def.types;
    const aAtk = effAtt.st.atk * (effAtt.status === "burn" ? 0.75 : 1);
    const aSpa = effAtt.st.spa * (effAtt.status === "poison" ? 0.75 : 1);
    const tDef = Math.max(1, def.st.def * (def.status === "sleep" ? 0.75 : 1));
    const tSpd = Math.max(1, def.st.spd * (def.status === "freeze" ? 0.75 : 1));
    const pRatio = aAtk / tDef;
    const sRatio = aSpa / tSpd;
    const lvTerm = 2 * effAtt.level / 5 + 2;
    const lvGap = lvGapFast(effAtt.level, def.level);
    const tgtHp = def.hp;
    let t0, t1, useFast;
    if (def.t0 !== undefined) {
      t0 = def.t0;
      t1 = def.t1;
      useFast = t0 >= 0;
    } else {
      const dLen = defTypes.length;
      t0 = dLen > 0 ? TYPE_ID[defTypes[0]] : -1;
      t1 = dLen === 2 ? TYPE_ID[defTypes[1]] : -1;
      useFast = dLen > 0 && dLen <= 2 && t0 !== undefined && (dLen === 1 || t1 !== undefined);
    }
    let best = null, bestScore = 0;
    let lethal = null, maxLethal = 0;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const eff = (useFast && mv.ti >= 0)
        ? (t1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + t0] * TYPE_MAT[mv.ti * TYPE_COUNT + t1] : TYPE_MAT[mv.ti * TYPE_COUNT + t0])
        : typeEff(mv.t, defTypes);
      if (eff === 0) continue;
      const isP = mv.c === "p";
      const aiPm = mv.dynP ? aiPowerMult(mv, effAtt, def) : 1;
      const sc = (lvTerm * mv.p * aiPm * (isP ? pRatio : sRatio) / 50 + 2) * (mv.a / 100) * mv.stabEnv * eff;
      if (sc > bestScore) { bestScore = sc; best = mv; }
      const pm = mv.dynP ? powerMult(mv, effAtt, def) : 1;
      const base = lvTerm * mv.mp * pm * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
      const stab = mv.typeless ? 1 : mv.stabEnv;
      const minDmg = Math.max(1, Math.floor(base * stab * eff * lvGap * 0.85));
      const scaled = dmgScale === 1 ? minDmg : Math.max(1, Math.round(minDmg * dmgScale));
      if (scaled > maxLethal) maxLethal = scaled;
      if (scaled >= tgtHp) {
        if (!lethal || mv.a > lethal.a || (mv.a === lethal.a && mv.p > lethal.p)) lethal = mv;
      }
    }
    cache.best = best || STRUGGLE;
    cache.maxLethal = maxLethal;
    return lethal;
  }

  // Reusable scratch buffers for lazy Pareto lethal construction (zero GC allocation per pair)
  const _ugParIdx = new Int32Array(64);
  const _ugParMin = new Int32Array(64);
  const _ugParEff = new Float64Array(64);

  function ugBuildPareto(dir, att, def, dmgScale) {
    const dmg = att.pool.dmg;
    const aAtk = att.st.atk;
    const aSpa = att.st.spa;
    const tDef = def.st.def > 1 ? def.st.def : 1;
    const tSpd = def.st.spd > 1 ? def.st.spd : 1;
    const lvTerm = 2 * att.level / 5 + 2;
    const lvGap = lvGapFast(att.level, def.level);
    const dt0 = def.t0;
    const dt1 = def.t1;
    const useFast = dt0 >= 0;
    let cnt = 0;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const eff = (useFast && mv.ti >= 0)
        ? (dt1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + dt0] * TYPE_MAT[mv.ti * TYPE_COUNT + dt1] : TYPE_MAT[mv.ti * TYPE_COUNT + dt0])
        : typeEff(mv.t, def.types);
      if (eff === 0) continue;
      const isP = mv.isPhys;
      const stab = mv.typeless ? 1 : mv.stabEnv;
      const baseMin = lvTerm * mv.mp * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
      const minDmg = Math.max(1, Math.floor(baseMin * stab * eff * lvGap * 0.85));
      const scaled = dmgScale === 1 ? minDmg : Math.max(1, Math.round(minDmg * dmgScale));
      // Insertion sort descending by (a, p, -idx) directly into flat scratch arrays (n <= 25)
      let pos = cnt;
      while (pos > 0) {
        const prevIdx = _ugParIdx[pos - 1];
        const pmv = dmg[prevIdx];
        if (mv.a > pmv.a || (mv.a === pmv.a && mv.p > pmv.p)) {
          _ugParIdx[pos] = prevIdx;
          _ugParMin[pos] = _ugParMin[pos - 1];
          _ugParEff[pos] = _ugParEff[pos - 1];
          pos--;
        } else {
          break;
        }
      }
      _ugParIdx[pos] = i;
      _ugParMin[pos] = scaled;
      _ugParEff[pos] = eff;
      cnt++;
    }
    if (cnt === 0) {
      dir.pareto = null;
      return null;
    }
    let seenMax = 0;
    const pareto = [];
    for (let k = 0; k < cnt; k++) {
      const sc = _ugParMin[k];
      if (sc > seenMax) {
        seenMax = sc;
        const mv = dmg[_ugParIdx[k]];
        const eff = _ugParEff[k];
        const isP = mv.isPhys;
        const stab = mv.typeless ? 1 : mv.stabEnv;
        const baseP = lvTerm * mv.p * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
        pareto.push({ mv, minDmg: sc, eff, prefix: baseP * stab * eff * lvGap });
      }
    }
    dir.pareto = pareto;
    return pareto;
  }

  function ugBuildStsList(dir, att, def) {
    const sts = att.pool.sts;
    let stsList = null;
    if (sts && sts.length > 0) {
      const dt0 = def.t0;
      const dt1 = def.t1;
      const useFast = dt0 >= 0;
      const dMask = def.typeMask;
      for (let i = sts.length - 1; i >= 0; i--) {
        const sm = sts[i];
        const scode = sm.stCode;
        if (scode === 1 && (dMask & TBIT_FIRE)) continue;
        if (scode === 2 && (dMask & TBIT_POISON_STEEL)) continue;
        if (scode === 3 && (dMask & TBIT_ICE)) continue;
        if (scode === 5 && (dMask & TBIT_ELECTRIC)) continue;
        const seff = (useFast && sm.ti >= 0)
          ? (dt1 >= 0 ? TYPE_MAT[sm.ti * TYPE_COUNT + dt0] * TYPE_MAT[sm.ti * TYPE_COUNT + dt1] : TYPE_MAT[sm.ti * TYPE_COUNT + dt0])
          : typeEff(sm.t, def.types);
        if (seff === 0) continue;
        if (!stsList) stsList = [];
        stsList.push(sm);
      }
    }
    dir.stsList = stsList;
    return stsList;
  }

  // Zero-allocation clean-state (stMask===0) directional scan for non-Ditto (attTpl, defTpl) pairs:
  // computes best move, exact calcHit prefix, maxLethal, and single-lethal fast flag; Pareto & stsList materialize lazily.
  function ugBuildDirScan(att, def, dmgScale) {
    const dmg = att.pool.dmg;
    const aAtk = att.st.atk;
    const aSpa = att.st.spa;
    const tDef = def.st.def > 1 ? def.st.def : 1;
    const tSpd = def.st.spd > 1 ? def.st.spd : 1;
    const pRatio = aAtk / tDef;
    const sRatio = aSpa / tSpd;
    const lvTerm = 2 * att.level / 5 + 2;
    const lvGap = lvGapFast(att.level, def.level);
    const dt0 = def.t0;
    const dt1 = def.t1;
    const useFast = dt0 >= 0;
    let best = null, bestIdx = -1, bestScore = 0, bestEff = 1, bestPrefix = 0, bestMinDmg = 0;
    let maxLethal = 0;
    let maxPriA = -1, maxPriP = -1, maxPriIdx = -1;
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const eff = (useFast && mv.ti >= 0)
        ? (dt1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + dt0] * TYPE_MAT[mv.ti * TYPE_COUNT + dt1] : TYPE_MAT[mv.ti * TYPE_COUNT + dt0])
        : typeEff(mv.t, def.types);
      if (eff === 0) continue;
      const isP = mv.isPhys;
      const spm = staticPowerMult(mv);
      const sc = (lvTerm * mv.p * spm * (isP ? pRatio : sRatio) / 50 + 2) * (mv.a / 100) * mv.stabEnv * eff;
      const stab = mv.typeless ? 1 : mv.stabEnv;
      const baseMin = lvTerm * mv.mp * spm * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
      const minDmg = Math.max(1, Math.floor(baseMin * stab * eff * lvGap * 0.85));
      const scaled = dmgScale === 1 ? minDmg : Math.max(1, Math.round(minDmg * dmgScale));
      if (sc > bestScore) {
        bestScore = sc;
        best = mv;
        bestIdx = i;
        bestEff = eff;
        bestMinDmg = scaled;
        const baseP = lvTerm * mv.p * spm * (isP ? aAtk : aSpa) / (isP ? tDef : tSpd) / 50 + 2;
        bestPrefix = baseP * stab * eff * lvGap;
      }
      if (scaled > maxLethal) maxLethal = scaled;
      if (mv.a > maxPriA || (mv.a === maxPriA && mv.p > maxPriP)) {
        maxPriA = mv.a;
        maxPriP = mv.p;
        maxPriIdx = i;
      }
    }
    if (!best) {
      best = STRUGGLE;
      bestEff = 1;
      const baseP = lvTerm * 50 * aAtk / tDef / 50 + 2;
      bestPrefix = baseP * 1 * 1 * lvGap;
    }
    const singleLethal = bestIdx >= 0 && bestIdx === maxPriIdx && bestMinDmg === maxLethal;
    const hasSts = att.pool.sts && att.pool.sts.length > 0;
    return {
      best,
      bestEff,
      bestPrefix,
      maxLethal,
      singleLethal,
      hasDynP: Boolean(att.pool.hasDynP),
      pareto: singleLethal || maxLethal === 0 ? null : undefined,
      stsList: hasSts ? undefined : null
    };
  }

  function ugGetPairEntry(ally, foe) {
    let pCache = ally._pairCache;
    const fid = foe._fid;
    if (!pCache || !fid || ally.id === 132 || foe.id === 132) return null;
    let entry = pCache.get(fid);
    if (entry === undefined) {
      const aDir = ugBuildDirScan(ally, foe, 1);
      const fDir = ugBuildDirScan(foe, ally, UG_FOE_DMG_SCALE);
      const dA = aDir.bestEff > 0 ? Math.max(1, Math.floor(aDir.bestPrefix * 0.925)) * (aDir.best.a / 100) : 0;
      const tKill = dA > 0 ? Math.max(1, foe.st.hp / dA) : 1000;
      const dB = fDir.bestEff > 0 ? Math.max(1, Math.floor(fDir.bestPrefix * 0.925)) * (fDir.best.a / 100) : 0;
      const tDie = dB > 0 ? Math.max(1, ally.st.hp / dB) : 1000;
      entry = { aDir, fDir, oaScore: Math.log2(tDie / tKill) };
      if (pCache.size > 2500) pCache.clear();
      pCache.set(fid, entry);
    }
    return entry;
  }

  function ugDealMultiHit(att, def, mv, eff, dmgScale, rand, critChance) {
    let dealt = 0;
    const mh = mv.mh;
    if (Array.isArray(mh)) {
      for (let hi = 0; hi < mh.length; hi++) {
        let dmg = calcHit(att, def, mv, mh[hi], eff, rand() < critChance, 0.85 + rand() * 0.15);
        if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
        const actual = def.hp < dmg ? def.hp : dmg;
        def.hp -= actual;
        dealt += actual;
        if (!def.hp) break;
      }
    } else {
      let hits = mh;
      if (mh === "2-5") {
        hits = 2;
        let r = rand();
        for (let i = 0; i < MULTI_HIT_ODDS.length && (r -= MULTI_HIT_ODDS[i]) > 0; i++) hits = i + 3;
      }
      const bp = mv.bp;
      for (let hi = 0; hi < hits; hi++) {
        let dmg = calcHit(att, def, mv, bp, eff, rand() < critChance, 0.85 + rand() * 0.15);
        if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
        const actual = def.hp < dmg ? def.hp : dmg;
        def.hp -= actual;
        dealt += actual;
        if (!def.hp) break;
      }
    }
    return dealt;
  }

  function ugPickParetoEntry(dirScan, att, def, dmgScale, dh) {
    let par = dirScan.pareto;
    if (par === undefined) par = ugBuildPareto(dirScan, att, def, dmgScale);
    if (par !== null) {
      for (let pi = 0; pi < par.length; pi++) {
        const pe = par[pi];
        if (pe.minDmg >= dh) return pe;
      }
    }
    return null;
  }

  function ugPickStatusFromList(dirScan, att, def) {
    let stsList = dirScan.stsList;
    if (stsList === undefined) stsList = ugBuildStsList(dirScan, att, def);
    if (stsList === null) return null;
    const dSt = def.status;
    const dConf = def.confused;
    if (dSt && dConf) return null;
    for (let si = 0; si < stsList.length; si++) {
      const cand = stsList[si];
      const sc = cand.stCode;
      if (sc === 6) {
        if (!dConf) return cand;
      } else if (!dSt) {
        if ((sc === 3 || sc === 4) && def.lockCd > 0) continue;
        return cand;
      }
    }
    return null;
  }

  // Compact (~40 lines) clean-state turn runner designed for V8 TurboFan inlining into ugFight1v1InPlace (zero allyDmg overhead)
  function ugRunTurnClean(att, def, dmgScale, rand, critChance, state, dirScan) {
    state.steps++;
    let mv = dirScan.best;
    let eff = dirScan.bestEff;
    let prefix = dirScan.bestPrefix;
    let isLethal = false;
    const dh = def.hp;
    if (dh <= dirScan.maxLethal) {
      if (dirScan.singleLethal) {
        isLethal = true;
      } else {
        const pe = ugPickParetoEntry(dirScan, att, def, dmgScale, dh);
        if (pe !== null) {
          mv = pe.mv;
          eff = pe.eff;
          prefix = pe.prefix;
          isLethal = true;
        }
      }
    }
    if (!isLethal && dirScan.stsList !== null) {
      const sm = ugPickStatusFromList(dirScan, att, def);
      if (sm !== null && (rand() < 0.3 || mv.typeless)) {
        if (rand() * 100 < sm.chance * ugStatusResist(def, sm.status)) {
          if (ugInflictStatus(def, sm.status, rand)) state.calm = 0;
        }
        return;
      }
    }
    const hitOk = att.missedPrev || rand() * 100 < mv.a;
    att.missedPrev = !hitOk;
    if (!hitOk || eff <= 0) return;

    let dealt;
    if (mv.mh !== null) {
      dealt = ugDealMultiHit(att, def, mv, eff, dmgScale, rand, critChance);
    } else {
      const crit = rand() < critChance;
      const roll = 0.85 + rand() * 0.15;
      let dmg = Math.floor(prefix * (crit ? 1.5 : 1) * roll);
      if (dmg < 1) dmg = 1;
      if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
      dealt = def.hp < dmg ? def.hp : dmg;
      def.hp -= dealt;
    }
    if (dealt > 0) {
      state.calm = 0;
      if (mv.dr && att.hp > 0) {
        att.hp = Math.min(att.st.hp, att.hp + Math.max(1, Math.ceil(att.st.hp * mv.dr)));
      }
      if (def.hp > 0 && mv.st !== null) {
        const stType = mv.stCode === 7 ? TRI_STATUSES[Math.floor(rand() * 3)] : mv.st[0];
        if (rand() * 100 < mv.stChance * ugStatusResist(def, stType)) {
          ugInflictStatus(def, stType, rand);
        }
      }
    }
  }

  function ugRunTurnSlow(att, def, dmgScale, rand, critChance, cache, state, dirScan, allyDmg, defTeam) {
    if (att.hp <= 0 || def.hp <= 0) return;
    state.steps++;
    let skip = false;
    const aSt = att.status;
    if (aSt !== null) {
      if (aSt === "sleep") {
        if (att.sleep > 0) {
          att.sleep--;
          skip = true;
        } else {
          att.status = null;
        }
      } else if (aSt === "freeze") {
        if (rand() < 0.2) att.status = null;
        else skip = true;
      } else if (aSt === "paralysis") {
        att.bit = (att.bit || 0) + 1;
        if (rand() < 0.25) skip = true;
      }
    }
    if (!skip && att.confused > 0) {
      att.confused--;
      if (att.confused > 0 && rand() < 0.33) {
        const selfDmg = Math.max(1, Math.floor((2 * att.level / 5 + 2) * 40 * att.st.atk / Math.max(1, att.st.def) / 50 + 2));
        att.hp = Math.max(0, att.hp - selfDmg);
        state.calm = 0;
        skip = true;
      }
    }

    if (!skip && att.hp > 0 && def.hp > 0) {
      const aStNow = att.status;
      const dStNow = def.status;
      const stMask = (aStNow === "burn" ? 1 : (aStNow === "poison" ? 2 : 0))
        | (dStNow === "sleep" ? 4 : (dStNow === "freeze" ? 8 : 0));
      const dynPool = Boolean(att.pool.hasDynP);

      let mv, eff, prefix = 0, usePrefix = false, sm = null;
      if (!dynPool && stMask === 0 && dirScan !== null) {
        let isLethal = false;
        mv = dirScan.best;
        eff = dirScan.bestEff;
        prefix = dirScan.bestPrefix;
        usePrefix = true;
        const dh = def.hp;
        if (dh <= dirScan.maxLethal) {
          if (dirScan.singleLethal) {
            isLethal = true;
          } else {
            const pe = ugPickParetoEntry(dirScan, att, def, dmgScale, dh);
            if (pe !== null) {
              mv = pe.mv;
              eff = pe.eff;
              prefix = pe.prefix;
              isLethal = true;
            }
          }
        }
        if (!isLethal && dirScan.stsList !== null) sm = ugPickStatusFromList(dirScan, att, def);
      } else {
        let lethal;
        if (dynPool || cache.mask !== stMask) {
          cache.mask = dynPool ? -1 : stMask;
          lethal = ugScanMoves(att, def, dmgScale, cache);
        } else if (def.hp <= cache.maxLethal) {
          lethal = lethalMove(att, def, dmgScale);
        } else {
          lethal = null;
        }
        if (!lethal && att.pool.sts && att.pool.sts.length) sm = ugPickStatusMove(att, def);
        mv = lethal || cache.best;
        eff = mv.typeless
          ? 1
          : ((def.t0 !== undefined && def.t0 >= 0 && mv.ti >= 0)
            ? (def.t1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + def.t0] * TYPE_MAT[mv.ti * TYPE_COUNT + def.t1] : TYPE_MAT[mv.ti * TYPE_COUNT + def.t0])
            : typeEff(mv.t, def.types));
      }

      if (sm && (rand() < 0.3 || mv.typeless)) {
        if (rand() * 100 < sm.chance * ugStatusResist(def, sm.status)) {
          if (ugInflictStatus(def, sm.status, rand, allyDmg !== null && !att.isFoe ? att.uid : -1)) state.calm = 0;
        }
      } else {
        const hitOk = att.missedPrev || rand() * 100 < mv.a;
        att.missedPrev = !hitOk;
        if (hitOk && eff > 0) {
          let dealt;
          if (mv.mh != null) {
            dealt = ugDealMultiHit(att, def, mv, eff, dmgScale, rand, critChance);
          } else if (usePrefix) {
            let dmg = Math.floor(prefix * (rand() < critChance ? 1.5 : 1) * (0.85 + rand() * 0.15));
            if (dmg < 1) dmg = 1;
            if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
            dealt = def.hp < dmg ? def.hp : dmg;
            def.hp -= dealt;
          } else {
            let dmg = calcHit(att, def, mv, mv.p, eff, rand() < critChance, 0.85 + rand() * 0.15);
            if (dmgScale !== 1) dmg = Math.max(1, Math.round(dmg * dmgScale));
            dealt = Math.min(def.hp, dmg);
            def.hp -= dealt;
          }
          if (dealt > 0) {
            if (allyDmg !== null && !att.isFoe && att.uid >= 0 && att.uid < allyDmg.length) {
              allyDmg[att.uid] += dealt;
            }
            state.calm = 0;
            if (mv.dr && att.hp > 0) {
              att.hp = Math.min(att.st.hp, att.hp + Math.max(1, Math.ceil(att.st.hp * mv.dr)));
            }
            if (def.hp > 0) {
              applyCureOnHit(mv, dealt, def);
              if (def.status === "freeze" && mv.t === "fire") def.status = null;
              if (mv.st) {
                const stType = mv.st[0] === "tri" ? TRI_STATUSES[Math.floor(rand() * 3)] : mv.st[0];
                if (rand() * 100 < mv.st[1] * ugStatusResist(def, stType)) {
                  ugInflictStatus(def, stType, rand, allyDmg !== null && !att.isFoe ? att.uid : -1);
                }
              }
            }
          }
        }
      }
    }

    // End-of-turn Lo(): paralysis duration (3 turns) & burn/poison DOT (5 turns)
    // Live Adventure.step() checks G().battle === b, skipping post-turn status when the killing blow ended the battle.
    if (att.hp > 0) {
      const eSt = att.status;
      if (eSt !== null) {
        let battleStillActive = def.hp > 0;
        if (!battleStillActive && defTeam !== null) {
          for (let i = 0; i < defTeam.length; i++) {
            if (defTeam[i].hp > 0) { battleStillActive = true; break; }
          }
        }
        if (battleStillActive) {
          if (eSt === "paralysis") {
            if ((att.bit || 0) >= 3) {
              att.status = null;
              att.bit = 0;
            }
          } else if (eSt === "burn" || eSt === "poison") {
            const dotDmg = Math.max(1, Math.floor(att.st.hp / 8));
            const dotDealt = att.hp < dotDmg ? att.hp : dotDmg;
            att.hp -= dotDealt;
            if (allyDmg !== null && att.isFoe && att.dotByAlly >= 0 && att.dotByAlly < allyDmg.length) {
              allyDmg[att.dotByAlly] += dotDealt;
            }
            state.calm = 0;
            att.bit = (att.bit || 0) + 1;
            if (att.bit >= 5 && att.hp > 0) {
              att.status = null;
              att.bit = 0;
              if (att.isFoe) att.dotByAlly = -1;
            }
          }
        }
      }
    }
  }

  // Zero-allocation internal 1v1 runner (writes steps & fled onto reusable fightState; allyDmg=null keeps hot path zero-overhead)
  function ugFight1v1InPlace(ally, foe, rand, teamRef, critChance, state, allyCache, foeCache, pairEntry, allyDmg) {
    state.steps = 0;
    state.calm = 0;
    state.fled = false;
    allyCache.mask = -1;
    foeCache.mask = -1;
    const aDir = pairEntry !== null ? pairEntry.aDir : null;
    const fDir = pairEntry !== null ? pairEntry.fDir : null;
    const aCleanOk = aDir !== null && !aDir.hasDynP;
    const fCleanOk = fDir !== null && !fDir.hasDynP;
    let turn = 0;

    while (ally.hp > 0 && foe.hp > 0) {
      if (turn > 0) {
        state.calm++;
        // Live v0.6.40 whole-squad HP% stall tiebreaker (STALL_ROUNDS=8, MAX_ROUNDS=200)
        if (state.calm > 8 || turn > 200) {
          state.steps++;
          let curSum = 0;
          let maxSum = 0;
          for (let i = 0; i < teamRef.length; i++) {
            const tm = teamRef[i];
            if (tm.hp > 0) curSum += tm.hp;
            maxSum += tm.st.hp > 1 ? tm.st.hp : 1;
          }
          if (curSum / maxSum > foe.hp / (foe.st.hp > 1 ? foe.st.hp : 1)) {
            foe.hp = 0;
            return;
          }
          state.fled = true;
          return;
        }
      }
      turn++;
      const aSpe = ally.status === "paralysis" ? ally.st.spe * 0.25 : ally.st.spe;
      const fSpe = foe.status === "paralysis" ? foe.st.spe * 0.25 : foe.st.spe;
      const allyFirst = aSpe > fSpe || (aSpe === fSpe && rand() < 0.5);
      if (allyFirst) {
        if (allyDmg === null && ally.status === null && ally.confused === 0 && foe.status === null && aCleanOk) {
          ugRunTurnClean(ally, foe, 1, rand, critChance, state, aDir);
        } else {
          ugRunTurnSlow(ally, foe, 1, rand, critChance, allyCache, state, aDir, allyDmg, null);
        }
        if (foe.hp > 0 && ally.hp > 0) {
          if (foe.status === null && foe.confused === 0 && ally.status === null && fCleanOk) {
            ugRunTurnClean(foe, ally, UG_FOE_DMG_SCALE, rand, critChance, state, fDir);
          } else {
            ugRunTurnSlow(foe, ally, UG_FOE_DMG_SCALE, rand, critChance, foeCache, state, fDir, allyDmg, teamRef);
          }
        }
      } else {
        if (foe.status === null && foe.confused === 0 && ally.status === null && fCleanOk) {
          ugRunTurnClean(foe, ally, UG_FOE_DMG_SCALE, rand, critChance, state, fDir);
        } else {
          ugRunTurnSlow(foe, ally, UG_FOE_DMG_SCALE, rand, critChance, foeCache, state, fDir, allyDmg, teamRef);
        }
        if (ally.hp > 0 && foe.hp > 0) {
          if (allyDmg === null && ally.status === null && ally.confused === 0 && foe.status === null && aCleanOk) {
            ugRunTurnClean(ally, foe, 1, rand, critChance, state, aDir);
          } else {
            ugRunTurnSlow(ally, foe, 1, rand, critChance, allyCache, state, aDir, allyDmg, null);
          }
        }
      }
    }
  }

  function ugFight1v1(ally, foe, rand, squadAllies, allyDmg) {
    const state = { steps: 0, calm: 0, fled: false };
    const allyCache = { mask: -1, best: null, maxLethal: 0 };
    const foeCache = { mask: -1, best: null, maxLethal: 0 };
    const teamRef = squadAllies && squadAllies.length ? squadAllies : [ally];
    const critChance = settings.combat?.CRIT_CHANCE ?? (1 / 24);
    const pairEntry = ugGetPairEntry(ally, foe);
    ugFight1v1InPlace(ally, foe, rand, teamRef, critChance, state, allyCache, foeCache, pairEntry, allyDmg || null);
    return { steps: state.steps, fled: state.fled };
  }

  function mulberry32(a) {
    let t = a >>> 0;
    return () => {
      t = (t + 0x6D2B79F5) >>> 0;
      let x = Math.imul(t ^ (t >>> 15), 1 | t);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleInPlace(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // Persistent integer-keyed Underground foe & ally template caches (flushed if combat config changes)
  let _ugCacheCfgSig = "";
  let _ugFoeSeq = 0;
  const UG_FOE_TPL_CACHE = new Map();
  const UG_ALLY_TPL_CACHE = new Map();

  function ugEnsureCacheConfig(hpBoost, rankStat, guardMult, overStart, after) {
    const sig = `${hpBoost}|${rankStat}|${guardMult}|${overStart}|${after}`;
    if (sig !== _ugCacheCfgSig) {
      _ugCacheCfgSig = sig;
      _ugFoeSeq = 0;
      UG_FOE_TPL_CACHE.clear();
      UG_ALLY_TPL_CACHE.clear();
    }
  }

  function ugTasteKey(taste) {
    if (!taste || typeof taste !== "object") return "";
    const u = taste.up || taste;
    return `${taste.h || ""}:${u.atk || 0},${u.def || 0},${u.spa || 0},${u.spd || 0},${u.spe || 0}`;
  }

  function ugGetOrBuildAllyTpl(sp, hpBoost, defaultShinyBonus) {
    const lv = Math.min(100, Math.max(1, sp.level || 100));
    const rank = sp.rank || 0;
    const shiny = Boolean(sp.shiny);
    const effShinyBonus = resolveShinyBonus(sp, defaultShinyBonus);
    const godStat = computeGodStat(sp);
    const statMult = sp.statMult || 1;
    const taste = sp.taste || null;
    const tastePct = sp.tastePct || 0;
    const tasteStat = sp.tasteStat || null;
    const ban = Array.isArray(sp.ban) && sp.ban.length ? sp.ban : null;
    const sig = `${sp.id}|${lv}|${rank}|${shiny ? 1 : 0}|${effShinyBonus}|${godStat}|${statMult}|${taste ? ugTasteKey(taste) : ""}|${tastePct}|${tasteStat || ""}|${ban ? ban.join(",") : ""}`;
    let tpl = UG_ALLY_TPL_CACHE.get(sig);
    if (!tpl) {
      const meta = getDexTypeMeta(sp.id, TABLES.dex[sp.id].t);
      tpl = {
        uid: 0,
        _oaKey: sig,
        _sig: sig,
        id: sp.id,
        level: lv,
        rank,
        shiny,
        shinyBonus: effShinyBonus,
        godStat,
        hpMult: hpBoost,
        statMult,
        taste,
        tastePct,
        tasteStat,
        isNight: false,
        ban,
        types: TABLES.dex[sp.id].t,
        t0: meta.t0,
        t1: meta.t1,
        typeMask: meta.typeMask,
        st: computeStats({ id: sp.id, level: lv, rank, shiny, shinyBonus: effShinyBonus, godStat, hpMult: hpBoost, statMult: sp.statMult, taste, tastePct, tasteStat }),
        pool: buildMovePool(sp.id, lv, null, false, ban),
        status: null,
        _pairCache: null,
        _evalCache: new Map()
      };
      if (UG_ALLY_TPL_CACHE.size >= 1024) {
        const oldestKey = UG_ALLY_TPL_CACHE.keys().next().value;
        if (oldestKey !== undefined) UG_ALLY_TPL_CACHE.delete(oldestKey);
      }
      UG_ALLY_TPL_CACHE.set(sig, tpl);
    }
    return tpl;
  }

  function ugGetOrBuildFoeTpl(foeId, lv, fRank, overIdx, sMult, hpBoost) {
    // 38-bit safe integer key: zero string allocation!
    const key = (((overIdx * 6 + fRank) * 101 + lv) * 131072) + foeId;
    let tpl = UG_FOE_TPL_CACHE.get(key);
    if (!tpl) {
      const types = TABLES.dex[foeId].t;
      const meta = getDexTypeMeta(foeId, types);
      if (UG_FOE_TPL_CACHE.size > 12000) {
        UG_FOE_TPL_CACHE.clear();
        _ugFoeSeq = 0;
        for (const at of UG_ALLY_TPL_CACHE.values()) {
          if (at._pairCache) at._pairCache.clear();
        }
      }
      tpl = {
        _fid: ++_ugFoeSeq,
        id: foeId,
        level: lv,
        rank: fRank,
        hpMult: hpBoost,
        statMult: sMult,
        types,
        t0: meta.t0,
        t1: meta.t1,
        typeMask: meta.typeMask,
        st: computeStats({ id: foeId, level: lv, rank: fRank, shiny: false, hpMult: hpBoost, statMult: sMult }),
        pool: buildMovePool(foeId, lv, null, false)
      };
      UG_FOE_TPL_CACHE.set(key, tpl);
    }
    return tpl;
  }

  const ugLoan = isBorrowedMon;
  function simulateUndergroundSquad(themeKey, squadSpecs, runs, opts) {
    const canonTheme = normalizeUndergroundTheme(themeKey);
    const th = canonTheme ? ugThemePool(canonTheme, opts) : null;
    const trackStats = Boolean(opts && opts.trackStats);
    const validSquad = (squadSpecs || []).filter(sp => sp && TABLES.dex[sp.id]).slice(0, UG.TEAM);
    const loans = validSquad.filter(ugLoan);
    if (!th || !validSquad.length || loans.length > 1) {
      const empty = { avgFloor: 0, maxFloor: 0, minFloor: 0, p20: 0, riskScore: 0, passFirstRate: 0, shardEq: 0, durationMin: 0, sph: 0, runs: 0, valid: false, loot: null };
      if (trackStats) {
        empty.dmgShares = [];
        empty.dmgPcts = [];
      }
      return empty;
    }
    const nRuns = Math.max(1, runs || 20);
    const fromFloor = Math.max(1, Number(opts?.fromFloor) || 150);
    const megaUnlocked = opts?.megaUnlocked !== false;
    const kalosDone = opts?.kalosDone !== undefined ? Boolean(opts.kalosDone) : megaUnlocked;
    const remainingMegaStones = opts?.remainingMegaStones;
    const stoneDry = opts?.stoneDry;
    const arceusUnlocked = opts?.arceusUnlocked !== false;
    const remainingPlates = opts?.remainingPlates;
    // Live v0.6.332 WEATHER.nightHere returns false inside Underground (Game.inSandbox() === true).
    const isNight = false;
    const defaultShinyBonus = opts?.defaultShinyBonus ?? 0.1;
    // Live Underground U() runs inside freshState() where autoSwitch !== false, so zn() calls qa() (Oa matchup picker) with shuffled team tie-breaking
    const randomOrder = opts?.shuffleOrder === true || opts?.autoSwitch === false;
    const wallBase = UG_WALL_FROM[fromFloor] ?? UG.WALL_MS;
    const { WALL_DEEP, WALL_SLOW, STEP_MS, FLOOR_EXTRA, EXTRA_FIGHTS } = UG;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const ugCfg = settings.UNDERGROUND || UG || {};
    const rankStat = ugCfg.RANK_STAT ?? 1.15;
    const guardMult = ugCfg.GUARD_MULT ?? 2;
    const frCfg = ugCfg.FOE_RANKS || { FROM: 100, EVERY: 50, AFTER: 0.01 };
    const rankMax = ugCfg.RANK_MAX ?? 5;
    const overStart = frCfg.FROM + rankMax * frCfg.EVERY;
    const overAfter = frCfg.AFTER ?? 0.01;
    const critChance = settings.combat?.CRIT_CHANCE ?? (1 / 24);
    ugEnsureCacheConfig(hpBoost, rankStat, guardMult, overStart, overAfter);

    const allyTplCache = opts?._allyTplCache || null;
    const nAllies = validSquad.length;
    const allyTemplates = new Array(nAllies);
    for (let i = 0; i < nAllies; i++) {
      const sp = validSquad[i];
      const cacheKey = allyTplCache && sp._batchCacheKey !== undefined ? sp._batchCacheKey : null;
      let tpl = cacheKey !== null ? allyTplCache.get(cacheKey) : null;
      if (!tpl || tpl._sig === undefined) {
        tpl = ugGetOrBuildAllyTpl(sp, hpBoost, defaultShinyBonus);
        if (cacheKey !== null) allyTplCache.set(cacheKey, tpl);
      }
      if (!tpl._pairCache) tpl._pairCache = new Map();
      allyTemplates[i] = tpl;
    }

    const usePaired = opts?.paired !== false;
    const baseSeed = (opts?.seed !== undefined && opts?.seed !== null)
      ? (opts.seed >>> 0)
      : (usePaired
        ? (canonTheme.charCodeAt(0) * 7919 + fromFloor * 101 + nRuns * 37) >>> 0
        : (canonTheme.charCodeAt(0) * 7919 + fromFloor * 101 + nRuns * 37 + validSquad.reduce((a, s) => a + s.id * 19 + (s.rank || 0) * 41, 0)) >>> 0);
    const rand = mulberry32(baseSeed);

    const collectDetails = Boolean(opts?._collectDetails);
    const allyDmg = trackStats ? new Float64Array(nAllies) : null;
    let sumFloor = 0, maxFloor = 0, minFloor = UG.FLOORS, sumSteps = 0, passFirstCount = 0;
    const clearedList = new Array(nRuns);
    const wipesList = collectDetails ? new Array(nRuns) : null;

    // Pre-allocate reusable mutable combat structs (zero per-run / per-fight allocations)
    const allies = new Array(nAllies);
    for (let i = 0; i < nAllies; i++) {
      const t = allyTemplates[i];
      allies[i] = {
        uid: i, _pairCache: t._pairCache, id: t.id, level: t.level, rank: t.rank, shiny: t.shiny, shinyBonus: t.shinyBonus,
        hpMult: t.hpMult, statMult: t.statMult, taste: t.taste, tastePct: t.tastePct, tasteStat: t.tasteStat, isNight: t.isNight, ban: t.ban,
        types: t.types, t0: t.t0, t1: t.t1, typeMask: t.typeMask, st: t.st, pool: t.pool,
        isFoe: false, hp: t.st.hp, status: null, bit: 0, confused: 0, sleep: 0, missedPrev: false, battleSr: 0
      };
    }
    const foe = {
      _fid: 0, id: 0, level: 1, rank: 0, hpMult: hpBoost, statMult: 1, isNight,
      types: null, t0: -1, t1: -1, typeMask: 0, st: null, pool: null,
      isFoe: true, dotByAlly: -1, hp: 0, status: null, bit: 0, confused: 0, sleep: 0, missedPrev: false, battleSr: 0,
      _dittoCache: null
    };
    const fightState = { steps: 0, calm: 0, fled: false };
    const allyStCache = { mask: -1, best: null, maxLethal: 0 };
    const foeStCache = { mask: -1, best: null, maxLethal: 0 };
    const aliveBuf = [];
    const wildPool = th.wild;
    const wildLen = wildPool.length;
    const guardPool = th.guard;
    const guardLen = guardPool.length;
    const maxUgFloors = UG.FLOORS || 1000;
    const campChance = UG.CAMP;
    const guardEveryFloor = UG.GUARD_EVERY;
    const teamMax = UG.TEAM;
    const extraFrom = EXTRA_FIGHTS.FROM;
    const extraMax = EXTRA_FIGHTS.MAX;
    const extraSpan = EXTRA_FIGHTS.TO - EXTRA_FIGHTS.FROM;
    const wallDeepFrom = WALL_DEEP.FROM;
    const wallDeepMs = WALL_DEEP.MS;

    const loadFoe = (tpl) => {
      foe._fid = tpl._fid;
      foe.id = tpl.id;
      foe.level = tpl.level;
      foe.rank = tpl.rank;
      foe.statMult = tpl.statMult;
      foe.types = tpl.types;
      foe.t0 = tpl.t0;
      foe.t1 = tpl.t1;
      foe.typeMask = tpl.typeMask;
      foe.st = tpl.st;
      foe.pool = tpl.pool;
      foe.dotByAlly = -1;
      foe.hp = tpl.st.hp;
      foe.status = null;
      foe.bit = 0;
      foe.confused = 0;
      foe.sleep = 0;
      foe.missedPrev = false;
      foe.battleSr = 0;
      if (foe._dittoCache !== null) foe._dittoCache = null;
    };

    const healAll = () => {
      for (let i = 0; i < nAllies; i++) {
        const a = allies[i];
        a.hp = a.st.hp;
        a.status = null;
        a.bit = 0;
        a.confused = 0;
        a.sleep = 0;
        a.missedPrev = false;
        a.battleSr = 0;
      }
    };

    let battleSteps = 0;
    const fightCurrentFoe = () => {
      // Live xa(): clears confusion, missedPrev, and per-battle status resistance c.sr; battleStart spends 1 Adventure.step() tick
      for (let i = 0; i < nAllies; i++) {
        const a = allies[i];
        a.confused = 0;
        a.missedPrev = false;
        a.battleSr = 0;
      }
      foe.battleSr = 0;
      battleSteps += 1;

      if (randomOrder) {
        aliveBuf.length = 0;
        for (let i = 0; i < nAllies; i++) if (allies[i].hp > 0) aliveBuf.push(allies[i]);
        shuffleInPlace(aliveBuf, rand);
        let oi = 0;
        let sentInitial = false;
        while (foe.hp > 0) {
          while (oi < aliveBuf.length && aliveBuf[oi].hp <= 0) oi++;
          if (oi >= aliveBuf.length) return false;
          if (sentInitial) battleSteps += 1; // Live zn(w): ally KO replacement spends 1 send:ally tick
          sentInitial = true;
          const fighter = aliveBuf[oi];
          const pairEntry = ugGetPairEntry(fighter, foe);
          ugFight1v1InPlace(fighter, foe, rand, allies, critChance, fightState, allyStCache, foeStCache, pairEntry, allyDmg);
          battleSteps += fightState.steps;
          if (fightState.fled) return true; // Live v0.6.292 trainer stall flee advances node without KO
        }
        return true;
      }
      // Default live U() + zn(): shuffle alive order for exact Oa tie-breaking, then pick highest matchupScore2v2 (live qa())
      let sentInitial = false;
      while (foe.hp > 0) {
        aliveBuf.length = 0;
        for (let i = 0; i < nAllies; i++) if (allies[i].hp > 0) aliveBuf.push(allies[i]);
        const aliveLen = aliveBuf.length;
        if (aliveLen === 0) return false;
        if (aliveLen > 1) shuffleInPlace(aliveBuf, rand);
        if (sentInitial) battleSteps += 1;
        sentInitial = true;
        let fighter = aliveBuf[0];
        let bestPair = ugGetPairEntry(fighter, foe);
        if (aliveLen > 1) {
          let bestSc = bestPair !== null ? bestPair.oaScore : matchupScore2v2(fighter, foe);
          for (let i = 1; i < aliveLen; i++) {
            const cand = aliveBuf[i];
            const cPair = ugGetPairEntry(cand, foe);
            const sc = cPair !== null ? cPair.oaScore : matchupScore2v2(cand, foe);
            if (sc > bestSc) {
              bestSc = sc;
              fighter = cand;
              bestPair = cPair;
            }
          }
        }
        ugFight1v1InPlace(fighter, foe, rand, allies, critChance, fightState, allyStCache, foeStCache, bestPair, allyDmg);
        battleSteps += fightState.steps;
        if (fightState.fled) return true;
      }
      return true;
    };

    for (let r = 0; r < nRuns; r++) {
      healAll();
      let cleared = fromFloor - 1;
      battleSteps = 0;
      let wallExtraSteps = 0;
      let wipeInfo = null;

      for (let f = fromFloor; f <= maxUgFloors; f++) {
        const lv = UG_FLOOR_LV[f];
        const overF = f > overStart ? f - overStart : 0;
        const sMult = overF > 0 ? 1 + overF * overAfter : 1;
        const wildOverIdx = overF > 0 ? (2 + overF * 2) : 0;
        const extra = f > extraFrom ? extraMax * Math.min(1, (f - extraFrom) / extraSpan) : 0;
        const nWilds = 1 + Math.floor(extra) + (extra % 1 && rand() < extra % 1 ? 1 : 0);

        let wiped = false;
        for (let w = 0; w < nWilds; w++) {
          const foeId = wildPool[Math.floor(rand() * wildLen)];
          const fRank = ugFoeRank(f, false, rand);
          const fTpl = ugGetOrBuildFoeTpl(foeId, lv, fRank, wildOverIdx, sMult, hpBoost);
          loadFoe(fTpl);
          if (!fightCurrentFoe()) {
            wiped = true;
            if (collectDetails) wipeInfo = { isGuard: false, foeId, floor: f };
            break;
          }
        }
        if (wiped) break;

        if (rand() < campChance) {
          healAll();
          battleSteps += 1; // Camp heal node spends 1 Adventure.step() tick
        }

        if (f % guardEveryFloor === 0) {
          healAll();
          battleSteps += 1; // Pre-guard camp heal node spends 1 Adventure.step() tick
          const gId = guardPool[Math.floor(rand() * guardLen)];
          const gRank = ugFoeRank(f, true, rand);
          const gStMult = sMult * guardMult;
          const guardOverIdx = overF > 0 ? (3 + overF * 2) : 1;
          const gTpl = ugGetOrBuildFoeTpl(gId, lv, gRank, guardOverIdx, gStMult, hpBoost);
          loadFoe(gTpl);
          if (!fightCurrentFoe()) {
            wiped = true;
            if (collectDetails) wipeInfo = { isGuard: true, foeId: gId, floor: f };
            break;
          }
        }

        cleared = f;
        let aliveCnt = 0;
        for (let i = 0; i < nAllies; i++) if (allies[i].hp > 0) aliveCnt++;
        const wallMs = f >= wallDeepFrom ? wallDeepMs : wallBase;
        wallExtraSteps += FLOOR_EXTRA + wallMs * WALL_SLOW[aliveCnt > teamMax ? teamMax : aliveCnt] / STEP_MS;
      }

      clearedList[r] = cleared;
      if (collectDetails) wipesList[r] = wipeInfo;
      if (cleared >= fromFloor) passFirstCount++;
      sumFloor += cleared;
      if (cleared > maxFloor) maxFloor = cleared;
      if (cleared < minFloor) minFloor = cleared;
      sumSteps += battleSteps + wallExtraSteps;
    }

    const avgFloor = Math.round(sumFloor / nRuns);
    const sortedCleared = clearedList.slice().sort((a, b) => a - b);
    const p20 = sortedCleared[Math.floor((nRuns - 1) * 0.2)] ?? 0;
    const riskScore = Math.round((0.9 * avgFloor + 0.1 * p20) * 10) / 10;
    const passFirstRate = Math.round((passFirstCount / nRuns) * 1000) / 1000;

    // Exact Monte Carlo mean E[loot(cleared_r)] directly from O(1) prefix table (zero per-floor object allocation!)
    const startF = Math.max(1, Math.floor(fromFloor));
    const lootMultCfg = ugCfg.LOOT_MULT ?? 1.2;
    const startBonus = UG_START_BONUS[startF] || 1;
    const mult = startBonus * lootMultCfg;
    const rollMult = Math.min(2, Math.max(1, mult));
    const geodeVal = ugGeodeShardValues();
    const gv0 = geodeVal[0], gv1 = geodeVal[1], gv2 = geodeVal[2], gv3 = geodeVal[3];
    const guardEvery = ugCfg.GUARD_EVERY ?? 10;
    const prefix = getUgLootPrefix(megaUnlocked, arceusUnlocked, guardEvery);
    const o0 = (startF - 1) * UG_LOOT_STRIDE;
    const p0_0 = prefix[o0], p0_1 = prefix[o0 + 1], p0_2 = prefix[o0 + 2], p0_3 = prefix[o0 + 3], p0_4 = prefix[o0 + 4];
    const p0_5 = prefix[o0 + 5], p0_6 = prefix[o0 + 6], p0_7 = prefix[o0 + 7], p0_8 = prefix[o0 + 8], p0_9 = prefix[o0 + 9];
    const p0_10 = prefix[o0 + 10], p0_11 = prefix[o0 + 11];
    const remStones = (remainingMegaStones !== undefined && remainingMegaStones !== null)
      ? Math.max(0, Math.floor(Number(remainingMegaStones) || 0))
      : 6;
    const dryNum = Math.max(0, Math.floor(Number(stoneDry) || 0));
    const remPlatesNum = (remainingPlates !== undefined && remainingPlates !== null)
      ? Math.max(0, Math.min(17, Math.floor(Number(remainingPlates) || 0)))
      : 17;
    const canMegaStone = megaUnlocked && kalosDone && remStones > 0;

    let accMoney = 0, accFight = 0, accWall = 0, accDirect = 0, accGeodeEq = 0, accShardEq = 0;
    let accGuards = 0, accCleared = 0, accFossils = 0, accPlates = 0, accMegaChance = 0;
    let accG0 = 0, accG1 = 0, accG2 = 0, accG3 = 0, accG4 = 0;
    let i0 = 0, i1 = 0, i2 = 0, i3 = 0, i4 = 0, i5 = 0, i6 = 0, i7 = 0, i8 = 0, i9 = 0, i10 = 0, i11 = 0;
    for (let r = 0; r < nRuns; r++) {
      const fl = clearedList[r];
      if (fl < startF) continue;
      const maxF = fl > maxUgFloors ? maxUgFloors : fl;
      const o1 = maxF * UG_LOOT_STRIDE;
      const fm = (prefix[o1] - p0_0) * mult;
      const wm = (prefix[o1 + 1] - p0_1) * rollMult;
      const ds = (prefix[o1 + 2] - p0_2) * mult + (prefix[o1 + 3] - p0_3) * rollMult;
      const gd = Math.round(prefix[o1 + 4] - p0_4);
      const g0 = (prefix[o1 + 5] - p0_5) * rollMult;
      const g1 = (prefix[o1 + 6] - p0_6) * rollMult;
      const g2 = (prefix[o1 + 7] - p0_7) * rollMult;
      const g3 = (prefix[o1 + 8] - p0_8) * rollMult;
      const g4 = (prefix[o1 + 9] - p0_9) * rollMult;
      const fos = (prefix[o1 + 10] - p0_10) * rollMult;
      const pl = (prefix[o1 + 11] - p0_11) * rollMult;
      const gEq = g0 * gv0 + g1 * gv1 + g2 * gv2 + g3 * gv3;
      const effPl = expectedDepletedPlates(pl, remPlatesNum);
      const msc = (canMegaStone && g4 > 0) ? expectedMegaStoneChance(g4, dryNum) : 0;

      accMoney += Math.round(fm + wm);
      accFight += Math.round(fm);
      accWall += Math.round(wm);
      accDirect += Math.round(ds * 10) / 10;
      accGeodeEq += Math.round(gEq);
      accShardEq += Math.round(ds + gEq);
      accGuards += gd;
      accCleared += maxF - startF + 1;
      accFossils += Math.round(fos * 100) / 100;
      accPlates += Math.round(effPl * 100) / 100;
      accMegaChance += Math.round(msc * 1000) / 1000;
      accG0 += Math.round(g0 * 100) / 100;
      accG1 += Math.round(g1 * 100) / 100;
      accG2 += Math.round(g2 * 100) / 100;
      accG3 += Math.round(g3 * 100) / 100;
      accG4 += Math.round(g4 * 100) / 100;
      i0 += Math.round((prefix[o1 + 12] - prefix[o0 + 12]) * rollMult * 100) / 100;
      i1 += Math.round((prefix[o1 + 13] - prefix[o0 + 13]) * rollMult * 100) / 100;
      i2 += Math.round((prefix[o1 + 14] - prefix[o0 + 14]) * rollMult * 100) / 100;
      i3 += Math.round((prefix[o1 + 15] - prefix[o0 + 15]) * rollMult * 100) / 100;
      i4 += Math.round((prefix[o1 + 16] - prefix[o0 + 16]) * rollMult * 100) / 100;
      i5 += Math.round((prefix[o1 + 17] - prefix[o0 + 17]) * rollMult * 100) / 100;
      i6 += Math.round((prefix[o1 + 18] - prefix[o0 + 18]) * rollMult * 100) / 100;
      i7 += Math.round((prefix[o1 + 19] - prefix[o0 + 19]) * rollMult * 100) / 100;
      i8 += Math.round((prefix[o1 + 20] - prefix[o0 + 20]) * rollMult * 100) / 100;
      i9 += Math.round((prefix[o1 + 21] - prefix[o0 + 21]) * rollMult * 100) / 100;
      i10 += Math.round((prefix[o1 + 22] - prefix[o0 + 22]) * rollMult * 100) / 100;
      i11 += Math.round((prefix[o1 + 23] - prefix[o0 + 23]) * rollMult * 100) / 100;
    }
    const loot = {
      fromFloor,
      toFloor: avgFloor,
      floorsCleared: Math.round((accCleared / nRuns) * 10) / 10,
      guards: Math.round((accGuards / nRuns) * 10) / 10,
      mult,
      rollMult,
      startBonus,
      money: Math.round(accMoney / nRuns),
      fightMoney: Math.round(accFight / nRuns),
      wallMoney: Math.round(accWall / nRuns),
      directShards: Math.round((accDirect / nRuns) * 10) / 10,
      geodeShardEq: Math.round(accGeodeEq / nRuns),
      shardEq: Math.round(accShardEq / nRuns),
      geodes: [
        Math.round((accG0 / nRuns) * 100) / 100,
        Math.round((accG1 / nRuns) * 100) / 100,
        Math.round((accG2 / nRuns) * 100) / 100,
        Math.round((accG3 / nRuns) * 100) / 100,
        Math.round((accG4 / nRuns) * 100) / 100
      ],
      fossils: Math.round((accFossils / nRuns) * 100) / 100,
      plates: Math.round((accPlates / nRuns) * 100) / 100,
      megaStoneChance: Math.round((accMegaChance / nRuns) * 1000) / 1000,
      items: {
        rareCandy: Math.round((i0 / nRuns) * 100) / 100,
        expCandyS: Math.round((i1 / nRuns) * 100) / 100,
        expCandyM: Math.round((i2 / nRuns) * 100) / 100,
        expCandyXL: Math.round((i3 / nRuns) * 100) / 100,
        expCandyBig: Math.round((i4 / nRuns) * 100) / 100,
        stone: Math.round((i5 / nRuns) * 100) / 100,
        stone2: Math.round((i6 / nRuns) * 100) / 100,
        evoItem: Math.round((i7 / nRuns) * 100) / 100,
        evoItemSinnoh: Math.round((i8 / nRuns) * 100) / 100,
        berry: Math.round((i9 / nRuns) * 100) / 100,
        berry2: Math.round((i10 / nRuns) * 100) / 100,
        starfBerry: Math.round((i11 / nRuns) * 100) / 100
      }
    };
    // Friendship scales ordinary rewards only. Geode value and rare drops stay unchanged.
    const bonus = Number(loans[0]?.lootBonus ?? loans[0]?.friendBonus);
    if (bonus > 0 && bonus <= 0.5) {
      const factor = 1 + bonus;
      loot.money = Math.round(loot.money * factor);
      loot.fightMoney = Math.round(loot.fightMoney * factor);
      loot.wallMoney = Math.round(loot.wallMoney * factor);
      loot.directShards = Math.round(accDirect / nRuns * factor * 10) / 10;
      loot.shardEq = Math.round((accShardEq + accDirect * bonus) / nRuns);
      loot.items.rareCandy = Math.round(i0 / nRuns * factor * 100) / 100;
      loot.items.expCandyS = Math.round(i1 / nRuns * factor * 100) / 100;
      loot.items.expCandyM = Math.round(i2 / nRuns * factor * 100) / 100;
      loot.items.expCandyXL = Math.round(i3 / nRuns * factor * 100) / 100;
      loot.items.expCandyBig = Math.round(i4 / nRuns * factor * 100) / 100;
      loot.items.stone = Math.round(i5 / nRuns * factor * 100) / 100;
      loot.items.stone2 = Math.round(i6 / nRuns * factor * 100) / 100;
      loot.items.evoItem = Math.round(i7 / nRuns * factor * 100) / 100;
      loot.items.evoItemSinnoh = Math.round(i8 / nRuns * factor * 100) / 100;
      loot.items.berry = Math.round(i9 / nRuns * factor * 100) / 100;
      loot.items.berry2 = Math.round(i10 / nRuns * factor * 100) / 100;
      loot.items.starfBerry = Math.round(i11 / nRuns * factor * 100) / 100;
    }
    const shardEq = loot.shardEq;
    // Live Underground Yn = kn + (Math.max(Ks.end ?? 0, Ks.at.at(-1) ?? Ks.steps) + 1) * STEP_MS
    const durationMin = Math.max(1, Math.round(((sumSteps / nRuns) + 1) * STEP_MS / 60000));
    const sph = Math.round(shardEq * 60 / durationMin);
    const result = {
      avgFloor,
      maxFloor,
      minFloor,
      p20,
      riskScore,
      passFirstRate,
      shardEq,
      durationMin,
      sph,
      fromFloor,
      maxWildDex: th.maxWildDex,
      runs: nRuns,
      guardsAvg: loot.guards,
      floorsCleared: loot.floorsCleared,
      loot,
      valid: true
    };
    if (trackStats) {
      let totalAllyDmg = 0;
      for (let i = 0; i < allyDmg.length; i++) totalAllyDmg += allyDmg[i];
      result.dmgShares = Array.from(allyDmg, (d) => (totalAllyDmg > 0 ? Number((d / totalAllyDmg).toFixed(4)) : 0));
      result.dmgPcts = result.dmgShares.map((s) => Math.round(s * 100));
    }
    if (collectDetails) {
      result._details = {
        floors: clearedList,
        wipes: wipesList,
        avgFloorExact: Math.round((sumFloor / nRuns) * 10) / 10,
        seed: baseSeed
      };
    }
    return result;
  }

  function compareUndergroundStarts(themeKey, squadSpecs, opts) {
    const canonTheme = normalizeUndergroundTheme(themeKey);
    const th = canonTheme ? ugThemePool(canonTheme, opts) : null;
    const validSquad = (squadSpecs || []).filter(sp => sp && TABLES.dex[sp.id]).slice(0, UG.TEAM);
    const emptyRes = {
      theme: canonTheme,
      rows: [],
      bestByLoot: null,
      bestBySph: null,
      recommended: null,
      switchedForTime: false,
      timeSavedMin: 0
    };
    if (!th || !validSquad.length) return emptyRes;

    const rawStarts = Array.isArray(opts?.starts) && opts.starts.length
      ? opts.starts
      : [1, 25, 50, 75, 100, 150];
    const hasMaxStart = opts?.maxStartFloor !== undefined && opts?.maxStartFloor !== null && Number.isFinite(Number(opts.maxStartFloor));
    const maxStartFloor = hasMaxStart ? Math.floor(Number(opts.maxStartFloor)) : Infinity;
    const startSet = new Set();
    for (let i = 0; i < rawStarts.length; i++) {
      const f = Math.floor(Number(rawStarts[i]));
      if (Number.isFinite(f) && f >= 1 && f <= maxStartFloor) startSet.add(f);
    }
    const starts = Array.from(startSet).sort((a, b) => a - b);
    if (!starts.length) return emptyRes;

    const nRuns = Math.max(1, Number(opts?.runs) || 20);
    const hasExplicitSeed = opts?.seed !== undefined && opts?.seed !== null;
    const baseUserSeed = hasExplicitSeed ? (opts.seed >>> 0) : 0;
    const sharedFoeCache = new Map();
    const sharedOaCache = new Map();

    const rows = starts.map((fromFloor) => {
      const startSeed = hasExplicitSeed ? ((baseUserSeed + fromFloor * 101) >>> 0) : undefined;
      const sim = simulateUndergroundSquad(canonTheme, validSquad, nRuns, {
        ...opts,
        fromFloor,
        paired: true,
        seed: startSeed,
        _foeTplCache: sharedFoeCache,
        _oaCache: sharedOaCache
      });
      return {
        fromFloor,
        avgFloor: sim.avgFloor,
        p20: sim.p20,
        riskScore: sim.riskScore,
        shardEq: sim.shardEq,
        durationMin: sim.durationMin,
        sph: sim.sph,
        passFirstRate: sim.passFirstRate,
        loot: sim.loot
      };
    });

    const bestByLoot = rows.slice().sort((a, b) =>
      (b.shardEq - a.shardEq) ||
      (b.riskScore - a.riskScore) ||
      (a.durationMin - b.durationMin) ||
      (a.fromFloor - b.fromFloor)
    )[0];

    const bestBySph = rows.slice().sort((a, b) =>
      (b.sph - a.sph) ||
      (b.shardEq - a.shardEq) ||
      (b.riskScore - a.riskScore) ||
      (a.durationMin - b.durationMin)
    )[0];

    const longTripMin = opts?.longTripMin ?? 300;
    const keepRatio = opts?.keepRatio ?? 0.97;
    const minSaveMin = opts?.minSaveMin ?? 30;
    const minPassRate = opts?.minPassRate ?? 0.80;

    let recommended = bestByLoot;
    let switchedForTime = false;
    let timeSavedMin = 0;

    if (bestByLoot && bestByLoot.shardEq > 0 && bestByLoot.durationMin >= longTripMin) {
      const eligible = rows.filter((row) =>
        row.fromFloor !== bestByLoot.fromFloor &&
        row.shardEq >= bestByLoot.shardEq * keepRatio &&
        (bestByLoot.durationMin - row.durationMin) >= minSaveMin &&
        row.passFirstRate >= minPassRate
      );
      if (eligible.length > 0) {
        eligible.sort((a, b) =>
          (a.durationMin - b.durationMin) ||
          (b.sph - a.sph) ||
          (b.shardEq - a.shardEq) ||
          (b.riskScore - a.riskScore) ||
          (a.fromFloor - b.fromFloor)
        );
        recommended = eligible[0];
        switchedForTime = true;
        timeSavedMin = bestByLoot.durationMin - recommended.durationMin;
      }
    }

    return {
      theme: canonTheme,
      rows,
      bestByLoot,
      bestBySph,
      recommended,
      switchedForTime,
      timeSavedMin
    };
  }

  function normalizeCustomUgSpec(sp, defaultShinyBonus) {
    if (!sp || typeof sp !== "object") return null;
    const id = Number(sp.id);
    if (!Number.isInteger(id) || !TABLES.dex[id]) return null;
    const level = Math.min(100, Math.max(1, Math.floor(Number(sp.level) || 100)));
    const rank = Math.min(5, Math.max(0, Math.floor(Number(sp.rank) || 0)));
    const rawShiny = Boolean(sp.shiny);
    const shinyAllowed = canBeShiny(id);
    const shiny = rawShiny && shinyAllowed;
    const shinyClamped = rawShiny && !shinyAllowed;
    const fallbackBonus = Math.max(0, Math.min(0.2, Number(defaultShinyBonus ?? 0.1) || 0));
    const shinyBonus = shiny ? resolveShinyBonus(sp, fallbackBonus) : 0;
    const taste = (sp.taste && typeof sp.taste === "object") ? sp.taste : null;
    const tastePct = (!taste && sp.tastePct) ? Math.max(0, Math.min(0.2, Number(sp.tastePct) || 0)) : 0;
    const tasteStat = (!taste && tastePct > 0 && sp.tasteStat) ? String(sp.tasteStat) : null;
    const ban = Array.isArray(sp.ban) && sp.ban.length ? sp.ban.slice() : null;
    const spec = {
      id,
      level,
      rank,
      shiny,
      shinyBonus,
      ...(sp.lent ? { lent: sp.lent } : {}),
      ...(ugLoan(sp) ? { isLent: true, statMult: sp.statMult, lootBonus: sp.lootBonus ?? sp.friendBonus } : {}),
      ...(sp.sb !== undefined && sp.sb !== null ? { sb: sp.sb } : {}),
      taste,
      tastePct,
      tasteStat,
      ban,
      types: TABLES.dex[id].t.slice()
    };
    if (sp.uid != null) spec.uid = sp.uid;
    if (sp._instanceKey != null) spec._instanceKey = sp._instanceKey;
    if (sp._item !== undefined) spec._item = sp._item;
    return { spec, shinyClamped };
  }

  function ugPercentileSorted(sorted, p) {
    const n = sorted.length;
    if (!n) return 0;
    if (n === 1) return sorted[0];
    const idx = (n - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo));
  }

  function buildUgMilestones(floors, fromFloor, minFloor, maxFloor) {
    const n = floors.length;
    if (!n) return [];
    const baseMin = 25;
    const maxGrid = Math.min(UG.FLOORS, Math.max(400, Math.ceil((Math.max(fromFloor, maxFloor) + 25) / 25) * 25));
    const grid = [];
    for (let f = baseMin; f <= maxGrid; f += 25) grid.push(f);

    const floor25 = (x) => Math.max(baseMin, Math.floor(x / 25) * 25);
    const ceil25 = (x) => Math.min(UG.FLOORS, Math.max(baseMin, Math.ceil(x / 25) * 25));

    const startAnchor = Math.max(baseMin, ceil25(fromFloor));
    const spreadLo = Math.max(startAnchor, floor25(minFloor));
    const spreadHi = Math.min(UG.FLOORS, Math.max(startAnchor, ceil25(maxFloor)));

    const active = grid.filter((f) => f >= spreadLo && f <= spreadHi);
    const pickedSet = new Set();

    if (active.length >= 6) {
      for (let i = 0; i < 6; i++) {
        const idx = Math.round((i * (active.length - 1)) / 5);
        pickedSet.add(active[idx]);
      }
    } else {
      for (let i = 0; i < active.length; i++) pickedSet.add(active[i]);
      const lowerCands = grid.filter((f) => f >= startAnchor && f < spreadLo);
      const lowerMajor = lowerCands.filter((f) => f % 50 === 0).reverse();
      const lowerMinor = lowerCands.filter((f) => f % 50 !== 0).reverse();
      const lowerOrdered = [];
      if (lowerCands.length > 0 && lowerCands[lowerCands.length - 1] % 50 !== 0 && pickedSet.size <= 3) {
        lowerOrdered.push(lowerCands[lowerCands.length - 1]);
      }
      for (let i = 0; i < lowerMajor.length; i++) {
        if (!lowerOrdered.includes(lowerMajor[i])) lowerOrdered.push(lowerMajor[i]);
      }
      for (let i = 0; i < lowerMinor.length; i++) {
        if (!lowerOrdered.includes(lowerMinor[i])) lowerOrdered.push(lowerMinor[i]);
      }
      for (let i = 0; i < lowerOrdered.length && pickedSet.size < 6; i++) {
        pickedSet.add(lowerOrdered[i]);
      }
      const upperCands = grid.filter((f) => f > spreadHi);
      for (let i = 0; i < upperCands.length && pickedSet.size < 5; i++) {
        pickedSet.add(upperCands[i]);
      }
      if (pickedSet.size < 5) {
        const belowStart = grid.filter((f) => f < startAnchor).reverse();
        for (let i = 0; i < belowStart.length && pickedSet.size < 5; i++) {
          pickedSet.add(belowStart[i]);
        }
      }
    }

    const thresholds = Array.from(pickedSet).sort((a, b) => a - b);
    return thresholds.map((floor) => {
      let count = 0;
      for (let i = 0; i < n; i++) {
        if (floors[i] >= floor) count++;
      }
      return {
        floor,
        count,
        pct: Math.round((count / n) * 100)
      };
    });
  }

  function buildUgWipeStats(wipes) {
    let totalWipes = 0;
    let guardWipes = 0;
    let wildWipes = 0;
    const killerMap = new Map();
    for (let i = 0; i < wipes.length; i++) {
      const w = wipes[i];
      if (!w) continue;
      totalWipes++;
      if (w.isGuard) guardWipes++;
      else wildWipes++;
      const key = `${w.isGuard ? "g" : "w"}:${w.foeId}`;
      let rec = killerMap.get(key);
      if (!rec) {
        rec = { id: w.foeId, isGuard: Boolean(w.isGuard), count: 0, sumFloor: 0 };
        killerMap.set(key, rec);
      }
      rec.count++;
      rec.sumFloor += w.floor || 0;
    }
    const guardWipePct = totalWipes > 0 ? Math.round((guardWipes / totalWipes) * 100) : 0;
    const wildWipePct = totalWipes > 0 ? (100 - guardWipePct) : 0;
    const topKillers = Array.from(killerMap.values())
      .sort((a, b) => (b.count - a.count) || (Number(b.isGuard) - Number(a.isGuard)) || (a.id - b.id))
      .slice(0, 5)
      .map((rec) => ({
        id: rec.id,
        isGuard: rec.isGuard,
        count: rec.count,
        pct: totalWipes > 0 ? Math.round((rec.count / totalWipes) * 100) : 0,
        avgFloor: rec.count > 0 ? Math.round(rec.sumFloor / rec.count) : 0
      }));
    return { totalWipes, guardWipes, wildWipes, guardWipePct, wildWipePct, topKillers };
  }

  function predictUndergroundCustomSquad(themeKey, squadSpecs, opts) {
    const rawTheme = typeof themeKey === "string" ? themeKey : "";
    const canonTheme = normalizeUndergroundTheme(themeKey);
    const th = canonTheme ? ugThemePool(canonTheme, opts) : null;
    const fromFloor = Math.max(1, Math.floor(Number(opts?.fromFloor) || 150));
    const nRuns = Math.max(1, Math.min(500, Math.floor(Number(opts?.runs) || 50)));
    // Live v0.6.292 Underground EventTeam uses beingOf() + teamApart():
    // max 1 Mega per 3-mon squad, 1 Normal + 1 Shiny allowed (except SINGLE_FORMS), 2 Normals or 2 Shinies blocked, TEAM_APART blocked.
    const allowMultiMega = opts?.allowMultiMega === true;
    const allowDupSpecies = opts?.allowDupSpecies === true;
    const ignoreTeamApart = opts?.ignoreTeamApart === true;

    const rawList = Array.isArray(squadSpecs) ? squadSpecs : [];
    const normalizedEntries = [];
    const warnings = [];
    let legalityValid = true;

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      if (item == null) continue;
      const norm = normalizeCustomUgSpec(item, opts?.defaultShinyBonus);
      if (!norm) {
        legalityValid = false;
        warnings.push(`槽位 ${i + 1} 包含无效宝可梦编号（#${item?.id ?? "?"}），已忽略`);
        continue;
      }
      normalizedEntries.push(norm);
    }

    if (normalizedEntries.length > 3) {
      legalityValid = false;
      warnings.push(`地下洞窟单队最多 3 只，已截取前 3 只参与预测（原共 ${normalizedEntries.length} 只）`);
    }

    const activeEntries = normalizedEntries.slice(0, 3);
    const squad = activeEntries.map((e) => e.spec);

    const emptyReturn = (extraWarning) => {
      if (extraWarning) warnings.push(extraWarning);
      return {
        valid: false,
        theme: canonTheme,
        rawTheme,
        themeTypes: th ? th.types.slice() : [],
        fromFloor,
        maxWildDex: th ? th.maxWildDex : ugMaxWildDex(opts),
        seed: opts?.seed !== undefined && opts?.seed !== null ? (opts.seed >>> 0) : 0,
        runs: 0,
        squad,
        legality: { valid: false, warnings },
        avgFloor: 0,
        avgFloorExact: 0,
        medianFloor: 0,
        p25Floor: 0,
        p75Floor: 0,
        minFloor: 0,
        maxFloor: 0,
        p20: 0,
        riskScore: 0,
        passFirstRate: 0,
        milestones: [],
        wipeStats: { totalWipes: 0, guardWipes: 0, wildWipes: 0, guardWipePct: 0, wildWipePct: 0, topKillers: [] },
        loot: null,
        shardEq: 0,
        sph: 0,
        durationMin: 0,
        guardsAvg: 0,
        floorsCleared: 0,
        sim: null,
        matchups: [],
        comparison: null
      };
    };

    if (!th) {
      legalityValid = false;
      return emptyReturn(`未知地下洞窟主题：${rawTheme || "(空)"}`);
    }
    if (!squad.length) {
      legalityValid = false;
      return emptyReturn("请至少选择 1 只有效宝可梦");
    }

    if (squad.filter(ugLoan).length > 1) return emptyReturn("地下洞窟每队最多使用一只好友助战");

    // Check #90225 / noShiny clamp notes
    for (let i = 0; i < activeEntries.length; i++) {
      if (activeEntries[i].shinyClamped) {
        warnings.push(`槽位 ${i + 1}（#${activeEntries[i].spec.id}）实机不可闪光，已自动按普通个体计算（无闪光加成）`);
      }
    }

    // Legality check across 1..3 members: duplicate UID, SINGLE_FORMS, TEAM_APART, 1-Mega cap, and beingOf (1 Normal + 1 Shiny OK; 2 Normals / 2 Shinies blocked)
    const ugLegalOpts = {
      elite: false,
      allowMultiMega,
      allowDupSpecies,
      ignoreTeamApart,
      maxLeg: Infinity
    };
    const built = [];
    for (let i = 0; i < squad.length; i++) {
      const cand = squad[i];
      let flaggedSpecific = false;
      for (let j = 0; j < built.length; j++) {
        const prev = built[j];
        if (
          (cand.uid != null && prev.uid != null && cand.uid === prev.uid) ||
          (cand._instanceKey != null && prev._instanceKey != null && cand._instanceKey === prev._instanceKey)
        ) {
          legalityValid = false;
          flaggedSpecific = true;
          warnings.push(`槽位 ${j + 1} 与槽位 ${i + 1} 使用了重复个体（相同 UID：${cand.uid ?? cand._instanceKey}），实机同队不可重复派出`);
          continue;
        }
        const sfPrev = singleFormOf(prev.id);
        const sfCand = singleFormOf(cand.id);
        if (sfPrev !== null && sfPrev === sfCand) {
          legalityValid = false;
          flaggedSpecific = true;
          warnings.push(`槽位 ${j + 1}（#${prev.id}）与槽位 ${i + 1}（#${cand.id}）属于同形态唯一宝可梦（#${sfPrev} 系，含异色与多形态，实机不可同队共存）`);
          continue;
        }
        if (!ignoreTeamApart && conflictsTeamApart(prev.id, cand.id)) {
          legalityValid = false;
          flaggedSpecific = true;
          warnings.push(`槽位 ${j + 1}（#${prev.id}）与槽位 ${i + 1}（#${cand.id}）触发实机互斥组合（捷克罗姆↔暗黑酋雷姆 / 莱希拉姆↔焰白酋雷姆），不可同队上阵`);
          continue;
        }
        if (!allowMultiMega && isMegaId(prev.id) && isMegaId(cand.id)) {
          legalityValid = false;
          flaggedSpecific = true;
          warnings.push(`槽位 ${j + 1}（#${prev.id}）与槽位 ${i + 1}（#${cand.id}）触发实机单队限 1 只 Mega 限制（地下洞窟 EventTeam 每队最多携带 1 只 Mega）`);
          continue;
        }
        if (!allowDupSpecies && teamSlotKey(prev, { elite: false, allowMultiMega }) === teamSlotKey(cand, { elite: false, allowMultiMega })) {
          legalityValid = false;
          flaggedSpecific = true;
          if (cand.shiny) {
            warnings.push(`槽位 ${j + 1} 与槽位 ${i + 1} 重复上阵了 2 只异色同种宝可梦（#${cand.id} ★），实机仅允许「1 普通 + 1 异色」同队，不允许 2 只同为异色`);
          } else {
            warnings.push(`槽位 ${j + 1} 与槽位 ${i + 1} 重复上阵了 2 只普通同种宝可梦（#${cand.id}），实机仅允许「1 普通 + 1 异色」同队，不允许 2 只同为普通`);
          }
        }
      }
      if (!isLegalAddition(built, cand, ugLegalOpts) && !flaggedSpecific) {
        legalityValid = false;
        warnings.push(`槽位 ${i + 1}（#${cand.id}）与前序槽位存在实机配队规则冲突`);
      }
      built.push(cand);
    }

    if (squad.length < 3) {
      warnings.push(`当前仅上阵 ${squad.length}/3 只宝可梦（可模拟单/双人推层，但实机挖墙将按 ${squad.length === 1 ? "1.8×" : "1.2×"} 减速且缺少轮换容错）`);
    }

    // Resolve deterministic seed matching simulateUndergroundSquad so default parity & CRN compareSquad both hold
    const usePaired = opts?.paired !== false;
    const resolvedSeed = (opts?.seed !== undefined && opts?.seed !== null)
      ? (opts.seed >>> 0)
      : (usePaired
        ? (canonTheme.charCodeAt(0) * 7919 + fromFloor * 101 + nRuns * 37) >>> 0
        : (canonTheme.charCodeAt(0) * 7919 + fromFloor * 101 + nRuns * 37 + squad.reduce((a, s) => a + s.id * 19 + (s.rank || 0) * 41, 0)) >>> 0);

    const sharedFoeCache = new Map();
    const simBaseOpts = {
      fromFloor,
      maxWildDex: th.maxWildDex,
      megaUnlocked: opts?.megaUnlocked !== false,
      kalosDone: opts?.kalosDone,
      remainingMegaStones: opts?.remainingMegaStones,
      stoneDry: opts?.stoneDry,
      arceusUnlocked: opts?.arceusUnlocked !== false,
      remainingPlates: opts?.remainingPlates,
      autoSwitch: opts?.autoSwitch,
      shuffleOrder: opts?.shuffleOrder,
      isNight: false,
      defaultShinyBonus: opts?.defaultShinyBonus,
      seed: resolvedSeed,
      _foeTplCache: sharedFoeCache,
      _collectDetails: true
    };

    const rawSim = simulateUndergroundSquad(canonTheme, squad, nRuns, simBaseOpts);
    const details = rawSim._details;
    const floors = details.floors;
    const sortedFloors = floors.slice().sort((a, b) => a - b);
    const avgFloorExact = details.avgFloorExact;
    const medianFloor = ugPercentileSorted(sortedFloors, 0.5);
    const p25Floor = ugPercentileSorted(sortedFloors, 0.25);
    const p75Floor = ugPercentileSorted(sortedFloors, 0.75);
    const milestones = buildUgMilestones(floors, fromFloor, rawSim.minFloor, rawSim.maxFloor);
    const wipeStats = buildUgWipeStats(details.wipes);
    const matchups = squad.map((sp) => getUndergroundMatchupSummary(sp, canonTheme, { maxWildDex: th.maxWildDex }));

    const cleanSim = {
      avgFloor: rawSim.avgFloor,
      avgFloorExact,
      maxFloor: rawSim.maxFloor,
      minFloor: rawSim.minFloor,
      p20: rawSim.p20,
      riskScore: rawSim.riskScore,
      passFirstRate: rawSim.passFirstRate,
      shardEq: rawSim.shardEq,
      durationMin: rawSim.durationMin,
      sph: rawSim.sph,
      fromFloor: rawSim.fromFloor,
      maxWildDex: rawSim.maxWildDex,
      runs: rawSim.runs,
      guardsAvg: rawSim.guardsAvg,
      floorsCleared: rawSim.floorsCleared,
      loot: rawSim.loot,
      valid: rawSim.valid
    };

    let comparison = null;
    if (Array.isArray(opts?.compareSquad) && opts.compareSquad.length > 0) {
      const normCompare = [];
      for (let i = 0; i < opts.compareSquad.length && normCompare.length < 3; i++) {
        const nc = normalizeCustomUgSpec(opts.compareSquad[i], opts?.defaultShinyBonus);
        if (nc) normCompare.push(nc.spec);
      }
      if (normCompare.length > 0) {
        const cmpRaw = simulateUndergroundSquad(canonTheme, normCompare, nRuns, simBaseOpts);
        const cmpAvgExact = cmpRaw._details ? cmpRaw._details.avgFloorExact : cmpRaw.avgFloor;
        const cmpSim = {
          avgFloor: cmpRaw.avgFloor,
          avgFloorExact: cmpAvgExact,
          maxFloor: cmpRaw.maxFloor,
          minFloor: cmpRaw.minFloor,
          p20: cmpRaw.p20,
          riskScore: cmpRaw.riskScore,
          passFirstRate: cmpRaw.passFirstRate,
          shardEq: cmpRaw.shardEq,
          durationMin: cmpRaw.durationMin,
          sph: cmpRaw.sph,
          fromFloor: cmpRaw.fromFloor,
          maxWildDex: cmpRaw.maxWildDex,
          runs: cmpRaw.runs,
          guardsAvg: cmpRaw.guardsAvg,
          floorsCleared: cmpRaw.floorsCleared,
          loot: cmpRaw.loot,
          valid: cmpRaw.valid
        };
        comparison = {
          squad: normCompare,
          sim: cmpSim,
          avgFloorDelta: Math.round((avgFloorExact - cmpAvgExact) * 10) / 10,
          shardEqDelta: rawSim.shardEq - cmpRaw.shardEq,
          sphDelta: rawSim.sph - cmpRaw.sph,
          durationDelta: rawSim.durationMin - cmpRaw.durationMin
        };
      }
    }

    return {
      valid: Boolean(rawSim && rawSim.valid),
      theme: canonTheme,
      rawTheme,
      themeTypes: th.types.slice(),
      fromFloor: rawSim.fromFloor,
      maxWildDex: th.maxWildDex,
      seed: resolvedSeed,
      runs: rawSim.runs,
      squad,
      legality: { valid: legalityValid, warnings },
      avgFloor: rawSim.avgFloor,
      avgFloorExact,
      medianFloor,
      p25Floor,
      p75Floor,
      minFloor: rawSim.minFloor,
      maxFloor: rawSim.maxFloor,
      p20: rawSim.p20,
      riskScore: rawSim.riskScore,
      passFirstRate: rawSim.passFirstRate,
      milestones,
      wipeStats,
      loot: rawSim.loot,
      shardEq: rawSim.shardEq,
      sph: rawSim.sph,
      durationMin: rawSim.durationMin,
      guardsAvg: rawSim.guardsAvg,
      floorsCleared: rawSim.floorsCleared,
      sim: cleanSim,
      matchups,
      comparison
    };
  }

  const UG_TYPE_CN = {
    normal: "一般", fire: "火", water: "水", grass: "草", electric: "电",
    ice: "冰", fighting: "格斗", poison: "毒", ground: "地面", flying: "飞行",
    psychic: "超能", bug: "虫", rock: "岩石", ghost: "幽灵", dragon: "龙",
    dark: "恶", steel: "钢", fairy: "妖精"
  };
  const ALL_COMBAT_TYPES = Object.keys(TYPE_CHART);
  const UG_HAZARD_PROFILE_CACHE = new Map();
  const UG_MATCHUP_SUMMARY_CACHE = new Map();

  function ugThemeHazardProfile(themeKey, opts) {
    const canon = normalizeUndergroundTheme(themeKey);
    const th = canon ? ugThemePool(canon, opts) : null;
    if (!th) return null;
    const ck = `${canon}|${th.maxWildDex}`;
    const hit = UG_HAZARD_PROFILE_CACHE.get(ck);
    if (hit) return hit;

    const guardByMoveType = {};
    const wildCountByMoveType = {};
    for (let i = 0; i < th.guard.length; i++) {
      const gid = th.guard[i];
      const pool = buildMovePool(gid, 100, null, false);
      const seenTypes = new Set();
      for (let j = 0; j < pool.dmg.length; j++) {
        const mv = pool.dmg[j];
        if (mv.p < 40) continue;
        seenTypes.add(mv.t);
      }
      for (const tp of seenTypes) {
        if (!guardByMoveType[tp]) guardByMoveType[tp] = [];
        guardByMoveType[tp].push(gid);
      }
    }
    for (let i = 0; i < th.wild.length; i++) {
      const wid = th.wild[i];
      const pool = buildMovePool(wid, 100, null, false);
      const seenTypes = new Set();
      for (let j = 0; j < pool.dmg.length; j++) {
        const mv = pool.dmg[j];
        if (mv.p < 40) continue;
        seenTypes.add(mv.t);
      }
      for (const tp of seenTypes) {
        wildCountByMoveType[tp] = (wildCountByMoveType[tp] || 0) + 1;
      }
    }
    const out = {
      theme: canon,
      types: th.types.slice(),
      guardTotal: th.guard.length,
      wildTotal: th.wild.length,
      maxWildDex: th.maxWildDex,
      guardByMoveType,
      wildCountByMoveType
    };
    UG_HAZARD_PROFILE_CACHE.set(ck, out);
    return out;
  }

  function getUndergroundMatchupSummary(monOrId, themeKey, opts) {
    const id = (monOrId && typeof monOrId === "object") ? Number(monOrId.id) : Number(monOrId);
    const mon = Number.isInteger(id) ? TABLES.dex[id] : null;
    const canon = normalizeUndergroundTheme(themeKey);
    if (!mon || !canon) return null;
    const prof = ugThemeHazardProfile(canon, opts);
    if (!prof) return null;
    const ban = (monOrId && typeof monOrId === "object" && Array.isArray(monOrId.ban) && monOrId.ban.length)
      ? monOrId.ban
      : (Array.isArray(opts?.ban) && opts.ban.length ? opts.ban : null);
    const lv = Math.min(100, Math.max(1, Number((monOrId && typeof monOrId === "object" ? monOrId.level : null) || opts?.level || 100)));
    const ck = !ban && lv === 100 ? `${id}|${canon}|${prof.maxWildDex}` : null;
    if (ck && UG_MATCHUP_SUMMARY_CACHE.has(ck)) return UG_MATCHUP_SUMMARY_CACHE.get(ck);

    const monTypes = mon.t.slice();
    const themeTypes = prof.types.slice();
    const themeTypeSet = new Set(themeTypes);
    const cn = (t) => UG_TYPE_CN[t] || t;

    const defensiveByType = {};
    const immunities = [];
    const resistances = [];
    const neutrals = [];
    const weaknesses = [];
    for (let i = 0; i < themeTypes.length; i++) {
      const tp = themeTypes[i];
      const mult = typeEff(tp, monTypes);
      defensiveByType[tp] = mult;
      if (mult === 0) immunities.push(tp);
      else if (mult < 1) resistances.push({ type: tp, mult });
      else if (mult === 1) neutrals.push(tp);
      else weaknesses.push({ type: tp, mult });
    }

    const pool = buildMovePool(id, lv, null, false, ban);
    const stabEffByType = {};
    const moveEffByType = {};
    const superEffectiveStab = [];
    const superEffectiveCoverage = [];
    for (let i = 0; i < themeTypes.length; i++) {
      const tp = themeTypes[i];
      let bestStab = 0;
      for (let m = 0; m < monTypes.length; m++) {
        const e = typeEff(monTypes[m], [tp]);
        if (e > bestStab) bestStab = e;
      }
      let bestMove = 0;
      for (let j = 0; j < pool.dmg.length; j++) {
        const mv = pool.dmg[j];
        if (mv.p < 40) continue;
        const e = typeEff(mv.t, [tp]);
        if (e > bestMove) bestMove = e;
      }
      stabEffByType[tp] = bestStab;
      moveEffByType[tp] = bestMove;
      if (bestStab >= 2) superEffectiveStab.push(tp);
      else if (bestMove >= 2) superEffectiveCoverage.push(tp);
    }

    // Coverage & primary hazards from actual theme guard + wild move pools
    const hazards = [];
    for (let i = 0; i < ALL_COMBAT_TYPES.length; i++) {
      const atkType = ALL_COMBAT_TYPES[i];
      const mult = typeEff(atkType, monTypes);
      if (mult < 2) continue;
      const isThemeType = themeTypeSet.has(atkType);
      const guardIds = prof.guardByMoveType[atkType] || [];
      const wildCount = prof.wildCountByMoveType[atkType] || 0;
      const wildPct = prof.wildTotal ? Math.round((wildCount / prof.wildTotal) * 1000) / 10 : 0;
      const notable4x = mult >= 4 && (isThemeType || guardIds.length > 0 || wildCount >= 3);
      const notable2x = mult >= 2 && (isThemeType || guardIds.length >= 2 || wildPct >= 15);
      if (!notable4x && !notable2x) continue;
      const srcParts = [];
      if (guardIds.length > 0) srcParts.push(`${guardIds.length}守卫`);
      if (wildCount > 0) srcParts.push(`${wildCount}野怪`);
      const srcText = srcParts.length ? `(${srcParts.join("+")})` : (isThemeType ? "(主题主属性)" : "");
      hazards.push({
        type: atkType,
        typeCn: cn(atkType),
        mult,
        isThemeType,
        guardCount: guardIds.length,
        guardTotal: prof.guardTotal,
        guardIds: guardIds.slice(),
        wildCount,
        wildTotal: prof.wildTotal,
        wildPct,
        label: `${mult >= 4 ? "⚠" : ""}${mult}×弱${cn(atkType)}${srcText}`
      });
    }
    hazards.sort((a, b) =>
      (b.mult - a.mult) ||
      (Number(b.isThemeType) - Number(a.isThemeType)) ||
      (b.guardCount - a.guardCount) ||
      (b.wildCount - a.wildCount)
    );

    const tags = [];
    const allResisted = weaknesses.length === 0 && neutrals.length === 0 && (immunities.length + resistances.length) === themeTypes.length;
    if (allResisted) {
      const parts = themeTypes.map((tp) => {
        const m = defensiveByType[tp];
        if (m === 0) return `${cn(tp)}0×`;
        if (m <= 0.25) return `${cn(tp)}0.25×`;
        return cn(tp);
      });
      tags.push({ kind: "resist", text: `全抗${parts.join("/")}` });
    } else {
      if (immunities.length) {
        tags.push({ kind: "immune", text: `免疫${immunities.map(cn).join("/")}(0×)` });
      }
      if (resistances.length) {
        const rTxt = resistances.map((r) => `${cn(r.type)}${r.mult <= 0.25 ? "0.25×" : "0.5×"}`).join("/");
        tags.push({ kind: "resist", text: `抗${rTxt}` });
      }
      if (neutrals.length) {
        tags.push({ kind: "neutral", text: `对${neutrals.map(cn).join("/")} 1×` });
      }
    }

    if (superEffectiveStab.length) {
      tags.push({ kind: "offense", text: `本系克${superEffectiveStab.map(cn).join("/")}` });
    } else if (superEffectiveCoverage.length) {
      tags.push({ kind: "offense", text: `补盲克${superEffectiveCoverage.map(cn).join("/")}` });
    }

    const shownHazards = hazards.slice(0, 2);
    for (let i = 0; i < shownHazards.length; i++) {
      const hz = shownHazards[i];
      tags.push({
        kind: hz.mult >= 4 ? "danger" : "warn",
        text: hz.label
      });
    }

    const has4xThemeWeak = hazards.some((h) => h.mult >= 4 && h.isThemeType);
    const has4xSevere = hazards.some((h) => h.mult >= 4 && (h.guardCount >= 1 || h.wildPct >= 8));
    let verdict;
    if (has4xThemeWeak || weaknesses.length >= 2) {
      verdict = "risky";
    } else if (allResisted && !has4xSevere) {
      verdict = "excellent";
    } else if (weaknesses.length === 0 && !has4xSevere) {
      verdict = "good";
    } else {
      verdict = "mixed";
    }

    const out = {
      monId: id,
      theme: canon,
      monTypes,
      themeTypes,
      maxWildDex: prof.maxWildDex,
      defensiveByType,
      immunities,
      resistances,
      neutrals,
      weaknesses,
      offensive: {
        stabTypes: monTypes,
        stabEffByType,
        moveEffByType,
        superEffectiveStab,
        superEffectiveCoverage
      },
      hazards,
      verdict,
      tags,
      summaryText: tags.map((t) => t.text).join(" · ")
    };
    if (ck) {
      if (UG_MATCHUP_SUMMARY_CACHE.size > 4000) UG_MATCHUP_SUMMARY_CACHE.clear();
      UG_MATCHUP_SUMMARY_CACHE.set(ck, out);
    }
    return out;
  }

  const UG_ITEM_BUCKET = {
    "rare-candy": "rareCandy",
    "exp-candy-s": "expCandyS",
    "exp-candy-m": "expCandyM",
    "exp-candy-xl": "expCandyXL",
    "exp-candy-big": "expCandyBig",
    "fire-stone": "stone",
    "water-stone": "stone",
    "thunder-stone": "stone",
    "leaf-stone": "stone",
    "moon-stone": "stone",
    "sun-stone": "stone2",
    "shiny-stone": "stone2",
    "dusk-stone": "stone2",
    "dawn-stone": "stone2",
    "ice-stone": "stone2",
    "kings-rock": "evoItem",
    "metal-coat": "evoItem",
    "dragon-scale": "evoItem",
    "prism-scale": "evoItem",
    "deep-sea-tooth": "evoItem",
    "deep-sea-scale": "evoItem",
    "oval-stone": "evoItemSinnoh",
    "protector": "evoItemSinnoh",
    "electirizer": "evoItemSinnoh",
    "magmarizer": "evoItemSinnoh",
    "reaper-cloth": "evoItemSinnoh",
    "razor-claw": "evoItemSinnoh",
    "razor-fang": "evoItemSinnoh",
    "cheri-berry": "berry",
    "pinap-berry": "berry",
    "lansat-berry": "berry",
    "golden-razz-berry": "berry2",
    "nanab-berry": "berry2",
    "enigma-berry": "berry2",
    "bluk-berry": "berry2",
    "starf-berry": "starfBerry"
  };

  function summarizeUndergroundSlotRes(slot, opts) {
    const res = slot?.res;
    if (!res || typeof res !== "object" || !Number.isFinite(Number(res.floors)) || !Array.isArray(res.loot)) {
      return null;
    }
    const stepMs = settings.UNDERGROUND?.STEP_MS ?? 2800;
    const guardEvery = settings.UNDERGROUND?.GUARD_EVERY ?? 10;
    const maxFloorsCap = settings.UNDERGROUND?.FLOORS ?? 1000;
    const fromFloor = Math.max(1, Math.floor(Number(slot.from ?? opts?.fromFloor) || 1));
    const finalFloor = Math.max(0, Math.min(maxFloorsCap, Math.floor(Number(res.floors) || 0)));
    const at = Array.isArray(res.at) ? res.at : [];
    const startMs = Math.max(0, Number(slot.start) || 0);
    const endMs = Math.max(0, Number(slot.end) || 0);
    const rawRecalledAt = (typeof slot.recalledAt === "number" && Number.isFinite(slot.recalledAt) && slot.recalledAt > 0)
      ? slot.recalledAt
      : ((typeof slot.recalled === "number" && Number.isFinite(slot.recalled) && slot.recalled > 0) ? slot.recalled : null);
    const recalled = Boolean(slot.recalled || rawRecalledAt !== null);
    const nowMs = opts?.nowMs !== undefined && Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now();
    const refMs = rawRecalledAt !== null ? rawRecalledAt : nowMs;
    const doneByTime = endMs > 0 && refMs >= endMs;
    const done = recalled || doneByTime;

    // Live v0.6.292 Ua(slot, now) floor progression
    let currentFloor = 0;
    if (at.length > 0 && startMs > 0) {
      const step = (refMs - startMs) / stepMs;
      while (currentFloor < at.length && at[currentFloor] <= step) currentFloor++;
      if (done && !recalled) {
        currentFloor = finalFloor;
      } else {
        currentFloor = Math.min(currentFloor, finalFloor);
      }
    } else {
      currentFloor = done ? finalFloor : Math.min(finalFloor, Math.max(0, fromFloor - 1));
    }
    const effectiveFloor = recalled ? currentFloor : finalFloor;
    const nextFloorMs = (!done && currentFloor < at.length && startMs > 0)
      ? Math.round(startMs + at[currentFloor] * stepMs)
      : null;

    const megaUnlocked = opts?.megaUnlocked !== false;
    const kalosDone = opts?.kalosDone !== undefined ? Boolean(opts.kalosDone) : megaUnlocked;
    const remainingMegaStones = (opts?.remainingMegaStones !== undefined && opts?.remainingMegaStones !== null)
      ? Math.max(0, Math.floor(Number(opts.remainingMegaStones) || 0))
      : 6;
    const stoneDry = Math.max(0, Math.floor(Number(opts?.stoneDry) || 0));
    const startBonus = UG_START_BONUS[fromFloor] || 1;
    const lootMultCfg = Number.isFinite(Number(slot.lm)) && Number(slot.lm) > 0
      ? Number(slot.lm)
      : (settings.UNDERGROUND?.LOOT_MULT ?? 1.2);
    const mult = startBonus * lootMultCfg;
    const rollMult = Math.min(2, Math.max(1, mult));
    const geodeVal = ugGeodeShardValues();
    const ownedPlateArr = Array.isArray(opts?.ownedPlates) ? opts.ownedPlates : [];

    const aggregateLootUpTo = (upToFloor) => {
      const cap = Math.max(0, Math.min(Math.floor(Number(upToFloor) || 0), res.loot.length));
      let fightMoney = 0;
      let wallMoney = 0;
      let directShards = 0;
      const geodes = [0, 0, 0, 0, 0];
      const rawItems = {};
      const items = {
        rareCandy: 0,
        expCandyS: 0,
        expCandyM: 0,
        expCandyXL: 0,
        expCandyBig: 0,
        stone: 0,
        stone2: 0,
        evoItem: 0,
        evoItemSinnoh: 0,
        berry: 0,
        berry2: 0,
        starfBerry: 0
      };
      const newPlates = [];
      const dupPlates = [];
      const fossilList = [];
      const rareEvents = [];
      const seenPlates = new Set(ownedPlateArr);

      for (let i = 0; i < cap; i++) {
        const floorNum = i + 1;
        if (floorNum < fromFloor) continue;
        const floorEntries = res.loot[i];
        if (!Array.isArray(floorEntries)) continue;
        let seenFightMoney = false;
        for (let j = 0; j < floorEntries.length; j++) {
          const entry = floorEntries[j];
          if (!entry || typeof entry !== "object") continue;
          const k = entry.k;
          if (k === "money") {
            const amt = Math.max(0, Number(entry.n) || 0);
            if (!entry.guard && !seenFightMoney) {
              seenFightMoney = true;
              fightMoney += amt;
            } else {
              wallMoney += amt;
            }
          } else if (k === "shards") {
            directShards += Math.max(0, Number(entry.n) || 0);
          } else if (k === "geode") {
            const tier = Math.max(0, Math.min(4, Math.floor(Number(entry.t) || 0)));
            geodes[tier]++;
            if (tier >= 3) {
              rareEvents.push({ floor: floorNum, kind: "geode", tier, guard: Boolean(entry.guard) });
            }
          } else if (k === "plate") {
            const pType = String(entry.type || "");
            const pTier = Math.max(0, Math.min(4, Math.floor(Number(entry.t) || 0)));
            if (!pType) continue;
            if (seenPlates.has(pType)) {
              geodes[pTier]++;
              dupPlates.push({ floor: floorNum, type: pType, convertedGeodeTier: pTier, guard: Boolean(entry.guard) });
              if (pTier >= 3) {
                rareEvents.push({ floor: floorNum, kind: "geode", tier: pTier, fromDupPlate: pType, guard: Boolean(entry.guard) });
              }
            } else {
              seenPlates.add(pType);
              newPlates.push({ floor: floorNum, type: pType, tier: pTier, guard: Boolean(entry.guard) });
              rareEvents.push({ floor: floorNum, kind: "plate", type: pType, tier: pTier, guard: Boolean(entry.guard) });
            }
          } else if (k === "fossil") {
            const fid = Number(entry.id);
            const flv = Math.max(1, Math.floor(Number(entry.lv) || 1));
            const freg = String(entry.reg || "");
            if (Number.isInteger(fid) && fid > 0) {
              fossilList.push({ floor: floorNum, id: fid, lv: flv, reg: freg, guard: Boolean(entry.guard) });
              rareEvents.push({ floor: floorNum, kind: "fossil", id: fid, lv: flv, reg: freg, guard: Boolean(entry.guard) });
            }
          } else if (k === "item") {
            const itemId = String(entry.id || "");
            if (!itemId) continue;
            rawItems[itemId] = (rawItems[itemId] || 0) + 1;
            const bkt = UG_ITEM_BUCKET[itemId];
            if (bkt) items[bkt]++;
          }
        }
      }

      let geodeShardEq = 0;
      for (let t = 0; t < 4; t++) geodeShardEq += geodes[t] * geodeVal[t];
      const floorsCleared = cap >= fromFloor ? (cap - fromFloor + 1) : 0;
      let guards = 0;
      if (cap === finalFloor && Number.isFinite(Number(res.guards))) {
        guards = Math.max(0, Math.floor(Number(res.guards)));
      } else if (guardEvery > 0 && cap >= fromFloor) {
        const firstGuard = Math.ceil(fromFloor / guardEvery) * guardEvery;
        if (firstGuard <= cap) guards = Math.floor((cap - firstGuard) / guardEvery) + 1;
      }
      const megaStoneChance = (megaUnlocked && kalosDone && remainingMegaStones > 0 && geodes[4] > 0)
        ? expectedMegaStoneChance(geodes[4], stoneDry)
        : 0;
      return {
        isExact: true,
        fromFloor,
        toFloor: cap,
        floorsCleared,
        guards,
        mult,
        rollMult,
        startBonus,
        money: Math.round(fightMoney + wallMoney),
        fightMoney: Math.round(fightMoney),
        wallMoney: Math.round(wallMoney),
        directShards: Math.round(directShards),
        geodeShardEq: Math.round(geodeShardEq),
        shardEq: Math.round(directShards + geodeShardEq),
        geodes,
        gemsNonSupreme: geodes[0] + geodes[1] + geodes[2] + geodes[3],
        fossils: fossilList.length,
        plates: newPlates.length,
        megaStoneChance: Math.round(megaStoneChance * 1000) / 1000,
        items,
        exactDetails: {
          rawItems,
          newPlates,
          dupPlates,
          fossils: fossilList,
          rareEvents
        }
      };
    };

    const loot = aggregateLootUpTo(effectiveFloor);
    const currentLoot = (!done && currentFloor < effectiveFloor)
      ? aggregateLootUpTo(currentFloor)
      : loot;
    const upcomingRareDrops = (!done && currentFloor < effectiveFloor)
      ? loot.exactDetails.rareEvents.filter((ev) => ev.floor > currentFloor)
      : [];

    const lost = res.lost === "guard" || res.lost === "wild" ? res.lost : null;
    const lostFloor = lost ? finalFloor + 1 : null;
    let lostFoeId = null;
    if (lost === "guard" && res.gfoes && typeof res.gfoes === "object") {
      const gid = Number(res.gfoes[lostFloor] ?? res.gfoes[String(lostFloor)]);
      if (Number.isInteger(gid) && gid > 0) lostFoeId = gid;
    } else if (lost === "wild" && Array.isArray(res.foes)) {
      const wid = Number(res.foes[finalFloor]);
      if (Number.isInteger(wid) && wid > 0) lostFoeId = wid;
    }
    const lostLabel = recalled
      ? "提前召回结算"
      : (lost === "guard"
        ? `止步 ${lostFloor}F 守卫`
        : (lost === "wild"
          ? `止步 ${lostFloor}F 野生`
          : (finalFloor >= maxFloorsCap ? `登顶 ${maxFloorsCap}F` : `完成 ${finalFloor}F`)));

    let durMs = 0;
    if (recalled && rawRecalledAt && startMs > 0) {
      durMs = Math.max(60000, rawRecalledAt - startMs);
    } else if (endMs > startMs) {
      durMs = endMs - startMs;
    } else if (Number.isFinite(Number(res.end)) && Number(res.end) > 0) {
      durMs = (Number(res.end) + 1) * stepMs;
    } else {
      durMs = 60000;
    }
    const durationMin = Math.max(1, Math.round(durMs / 60000));
    const sph = Math.round((loot.shardEq * 60) / durationMin);

    return {
      isExact: true,
      fromFloor,
      currentFloor,
      finalFloor,
      effectiveFloor,
      nextFloorMs,
      done,
      recalled,
      recalledAt: rawRecalledAt,
      guards: loot.guards,
      lost,
      lostFloor,
      lostFoeId,
      lostLabel,
      durationMin,
      sph,
      loot,
      currentLoot,
      upcomingRareDrops
    };
  }

  function evaluateActiveUndergroundSlot(slot, opts) {
    if (!slot || typeof slot !== "object") {
      return {
        valid: false,
        isExact: false,
        id: "",
        bay: null,
        theme: null,
        rawTheme: "",
        themeTypes: [],
        fromFloor: 1,
        squad: [],
        matchups: [],
        sim: null,
        avgFloor: 0,
        maxFloor: 0,
        minFloor: 0,
        currentFloor: null,
        finalFloor: null,
        effectiveFloor: 0,
        nextFloorMs: null,
        durationMin: 0,
        shardEq: 0,
        sph: 0,
        loot: null,
        exactRes: null,
        startMs: 0,
        endMs: 0,
        totalMs: 0,
        elapsedMs: 0,
        remainingMs: 0,
        remainingMin: 0,
        progressPct: 0,
        recalled: false,
        recalledAt: null,
        isComplete: false,
        status: "invalid",
        statusLabel: "无效槽位"
      };
    }
    const rawTheme = typeof slot.theme === "string" ? slot.theme : "";
    const canonTheme = normalizeUndergroundTheme(rawTheme);
    const th = canonTheme ? ugThemePool(canonTheme, opts) : null;
    const bay = (slot.bay !== undefined && slot.bay !== null && Number.isFinite(Number(slot.bay)))
      ? Math.trunc(Number(slot.bay))
      : null;
    const fromFloor = Math.max(1, Math.floor(Number(slot.from ?? opts?.fromFloor) || 1));
    const maxWildDex = ugMaxWildDex(opts);
    const nowMs = opts?.nowMs !== undefined && Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now();
    const startMs = Math.max(0, Number(slot.start) || 0);
    const endMs = Math.max(0, Number(slot.end) || 0);
    const recalledAt = (typeof slot.recalledAt === "number" && Number.isFinite(slot.recalledAt) && slot.recalledAt > 0)
      ? slot.recalledAt
      : ((typeof slot.recalled === "number" && Number.isFinite(slot.recalled) && slot.recalled > 0) ? slot.recalled : null);
    const recalled = Boolean(slot.recalled || recalledAt !== null);
    const totalMs = endMs > startMs ? (endMs - startMs) : 0;
    const elapsedMs = startMs > 0 ? Math.max(0, (recalledAt ?? nowMs) - startMs) : 0;
    const remainingMs = recalled ? 0 : (endMs > 0 ? Math.max(0, endMs - nowMs) : 0);
    const remainingMin = remainingMs > 0 ? Math.ceil(remainingMs / 60000) : 0;
    const isComplete = recalled || (endMs > 0 && nowMs >= endMs);
    const progressPct = isComplete
      ? 100
      : (totalMs > 0 ? Math.max(0, Math.min(99, Math.round((elapsedMs / totalMs) * 100))) : 0);
    const status = recalled ? "recalled" : (isComplete ? "ready" : "mining");
    const statusLabel = recalled ? "已召回·待结算" : (isComplete ? "已完成·可收取" : "挖矿中");

    const lookupMon = (uid) => {
      if (!uid || !opts?.monsByUid) return null;
      if (typeof opts.monsByUid.get === "function") return opts.monsByUid.get(uid) || null;
      return opts.monsByUid[uid] || null;
    };

    const rawMons = Array.isArray(slot.mons) ? slot.mons : [];
    const squad = [];
    for (let i = 0; i < rawMons.length && squad.length < 3; i++) {
      const m = rawMons[i];
      const id = Number(m?.id);
      if (!Number.isInteger(id) || !TABLES.dex[id]) continue;
      const full = lookupMon(m.uid);
      const level = Math.max(1, Math.min(100, Math.floor(Number(m.level ?? full?.level) || 1)));
      const rank = Math.max(0, Math.min(5, Math.floor(Number(m.rank ?? full?.rank) || 0)));
      const shiny = Boolean(m.shiny ?? full?.shiny) && canBeShiny(id);
      const lent = m.lent || full?.lent || null;
      const sb = m.sb !== undefined && m.sb !== null ? m.sb : full?.sb;
      const shinyBonus = shiny
        ? resolveShinyBonus({ id, shiny, lent, sb, shinyBonus: m.shinyBonus ?? full?.shinyBonus }, opts?.defaultShinyBonus ?? 0.1)
        : 0;
      const taste = m.taste || m.saveTaste || full?.taste || full?.saveTaste || null;
      const ban = m.ban || full?.ban || null;
      const matchup = canonTheme ? getUndergroundMatchupSummary({ id, level, ban }, canonTheme, { maxWildDex }) : null;
      squad.push({
        id,
        uid: m.uid || full?.uid || null,
        ...(lent || ugLoan(m) || ugLoan(full) ? {
          lent, isLent: true, statMult: m.statMult ?? full?.statMult,
          lootBonus: m.lootBonus ?? m.friendBonus ?? full?.lootBonus ?? full?.friendBonus ?? slot.fb
        } : {}),
        level,
        rank,
        shiny,
        shinyBonus,
        taste,
        ban,
        types: TABLES.dex[id].t.slice(),
        matchup
      });
    }

    // Live v0.6.292 precomputes the entire expedition outcome into save.under.slots[i].res on dispatch.
    const exactRes = summarizeUndergroundSlotRes(slot, opts);
    if (exactRes) {
      const sim = {
        valid: true,
        isExact: true,
        avgFloor: exactRes.effectiveFloor,
        avgFloorExact: exactRes.effectiveFloor,
        maxFloor: exactRes.effectiveFloor,
        minFloor: exactRes.effectiveFloor,
        currentFloor: exactRes.currentFloor,
        finalFloor: exactRes.finalFloor,
        durationMin: exactRes.durationMin,
        shardEq: exactRes.loot.shardEq,
        sph: exactRes.sph,
        runs: 1,
        loot: exactRes.loot,
        exactRes
      };
      return {
        valid: true,
        isExact: true,
        id: slot.id || "",
        bay,
        theme: canonTheme,
        rawTheme,
        themeTypes: th ? th.types.slice() : [],
        fromFloor,
        squad,
        matchups: squad.map((m) => m.matchup),
        sim,
        avgFloor: exactRes.effectiveFloor,
        maxFloor: exactRes.effectiveFloor,
        minFloor: exactRes.effectiveFloor,
        currentFloor: exactRes.currentFloor,
        finalFloor: exactRes.finalFloor,
        effectiveFloor: exactRes.effectiveFloor,
        nextFloorMs: exactRes.nextFloorMs,
        durationMin: exactRes.durationMin,
        shardEq: exactRes.loot.shardEq,
        sph: exactRes.sph,
        loot: exactRes.loot,
        exactRes,
        startMs,
        endMs,
        totalMs,
        elapsedMs,
        remainingMs,
        remainingMin,
        progressPct,
        recalled,
        recalledAt,
        isComplete,
        status,
        statusLabel
      };
    }

    const nRuns = Math.max(4, Math.min(40, Math.floor(Number(opts?.runs || 16))));
    let seedHash = 2166136261;
    const seedKey = `${canonTheme || rawTheme}|${bay ?? ""}|${fromFloor}|${startMs}|${squad.map((m) => `${m.id}:${m.level}:${m.rank}:${m.shiny ? 1 : 0}`).join(",")}`;
    for (let i = 0; i < seedKey.length; i++) {
      seedHash ^= seedKey.charCodeAt(i);
      seedHash = Math.imul(seedHash, 16777619) >>> 0;
    }

    const sim = (canonTheme && squad.length)
      ? simulateUndergroundSquad(canonTheme, squad, nRuns, {
          fromFloor,
          maxWildDex,
          megaUnlocked: opts?.megaUnlocked !== false,
          kalosDone: opts?.kalosDone,
          remainingMegaStones: opts?.remainingMegaStones,
          stoneDry: opts?.stoneDry,
          arceusUnlocked: opts?.arceusUnlocked !== false,
          remainingPlates: opts?.remainingPlates,
          isNight: false,
          defaultShinyBonus: opts?.defaultShinyBonus,
          seed: opts?.seed !== undefined ? (opts.seed >>> 0) : seedHash
        })
      : null;

    return {
      valid: Boolean(sim && sim.valid),
      isExact: false,
      id: slot.id || "",
      bay,
      theme: canonTheme,
      rawTheme,
      themeTypes: th ? th.types.slice() : [],
      fromFloor,
      squad,
      matchups: squad.map((m) => m.matchup),
      sim,
      avgFloor: sim?.avgFloor || 0,
      maxFloor: sim?.maxFloor || 0,
      minFloor: sim?.minFloor || 0,
      currentFloor: null,
      finalFloor: null,
      effectiveFloor: sim?.avgFloor || 0,
      nextFloorMs: null,
      durationMin: sim?.durationMin || 0,
      shardEq: sim?.shardEq || 0,
      sph: sim?.sph || 0,
      loot: sim?.loot || null,
      exactRes: null,
      startMs,
      endMs,
      totalMs,
      elapsedMs,
      remainingMs,
      remainingMin,
      progressPct,
      recalled,
      recalledAt,
      isComplete,
      status,
      statusLabel
    };
  }

  function ugEstimateRefFloor(specs, fromFloor) {
    const startF = Math.max(1, Number(fromFloor) || 150);
    if (!Array.isArray(specs) || !specs.length) return Math.max(startF + 25, 220);
    const ranked = [];
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      if (!sp || !TABLES.dex[sp.id]) continue;
      const lv = Math.min(100, Math.max(1, Number(sp.level) || 100));
      const rk = Math.min(5, Math.max(0, Math.floor(Number(sp.rank) || 0)));
      const sh = Boolean(sp.shiny) && canBeShiny(sp.id) ? 1 : 0;
      const pwr = rk * 200 + lv * 3 + sh * 25;
      ranked.push({ lv, rk, sh, pwr });
    }
    if (!ranked.length) return Math.max(startF + 25, 220);
    ranked.sort((a, b) => b.pwr - a.pwr);
    const topN = Math.min(3, ranked.length);
    let sumLv = 0, sumRk = 0, sumSh = 0;
    for (let i = 0; i < topN; i++) {
      sumLv += ranked[i].lv;
      sumRk += ranked[i].rk;
      sumSh += ranked[i].sh;
    }
    const avgLv = sumLv / topN;
    const avgRk = sumRk / topN;
    const avgSh = sumSh / topN;
    const est = avgLv < 85
      ? Math.round(avgLv + 15)
      : Math.round(125 + avgRk * 43 + avgSh * 10);
    return Math.max(startF + 20, Math.min(350, est));
  }

  // Fast integer legality checker for deduplicated Underground candidate lists (elite=false, maxLeg=Infinity; preserves AllInOne loan & physUid checks)
  function ugBuildLegalHelper(specs, ugLegalOpts) {
    const n = specs.length;
    const underground = Boolean(ugLegalOpts && ugLegalOpts.underground);
    const allowMultiMega = Boolean(ugLegalOpts && ugLegalOpts.allowMultiMega);
    const allowDupSpecies = Boolean(ugLegalOpts && ugLegalOpts.allowDupSpecies);
    const ignoreTeamApart = Boolean(ugLegalOpts && ugLegalOpts.ignoreTeamApart);
    const slotKeyInt = new Int32Array(n);
    const specId = new Int32Array(n);
    const apartPartner = new Int32Array(n);
    const isLoan = underground ? new Uint8Array(n) : null;
    const physUidInt = new Int32Array(n);
    const keyMap = new Map();
    const physMap = new Map();
    let nextKeyId = 1;
    let nextPhysId = 1;

    // Build quick lookup from TEAM_APART
    const apartMap = new Map();
    if (!ignoreTeamApart) {
      for (let i = 0; i < TEAM_APART.length; i++) {
        const pair = TEAM_APART[i];
        if (!Array.isArray(pair[1])) {
          apartMap.set(pair[0], pair[1]);
          apartMap.set(pair[1], pair[0]);
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const sp = specs[i];
      if (!sp || sp.id == null) {
        slotKeyInt[i] = -2;
        continue;
      }
      const id = Number(sp.id);
      specId[i] = id;
      apartPartner[i] = apartMap.get(id) || 0;
      if (isLoan && ugLoan(sp)) isLoan[i] = 1;
      const rawPhys = sp.sourceUid != null
        ? String(sp.sourceUid)
        : (sp.uid != null ? String(sp.uid).replace(/:unequip$/, "") : null);
      if (rawPhys) {
        let pid = physMap.get(rawPhys);
        if (pid === undefined) {
          pid = nextPhysId++;
          physMap.set(rawPhys, pid);
        }
        physUidInt[i] = pid;
      }
      const sk = allowDupSpecies
        ? (!allowMultiMega && isMegaId(id) ? "mega" : null)
        : teamSlotKeyFast(sp, false, allowMultiMega);
      if (sk === null) {
        slotKeyInt[i] = -1;
      } else {
        let kid = keyMap.get(sk);
        if (kid === undefined) {
          kid = nextKeyId++;
          keyMap.set(sk, kid);
        }
        slotKeyInt[i] = kid;
      }
    }

    const pairOk = (a, b) => {
      if (a === b) return false;
      const skA = slotKeyInt[a];
      if (skA === -2 || slotKeyInt[b] === -2) return false;
      if (isLoan && isLoan[a] && isLoan[b]) return false;
      const pA = physUidInt[a];
      if (pA !== 0 && pA === physUidInt[b]) return false;
      if (skA !== -1 && skA === slotKeyInt[b]) return false;
      const apA = apartPartner[a];
      if (apA !== 0 && apA === specId[b]) return false;
      return true;
    };

    const isLegalArr = (arr) => {
      const len = arr.length;
      if (len <= 1) return len === 0 || slotKeyInt[arr[0]] !== -2;
      if (len === 2) return pairOk(arr[0], arr[1]);
      if (len === 3) return pairOk(arr[0], arr[1]) && pairOk(arr[0], arr[2]) && pairOk(arr[1], arr[2]);
      for (let i = 0; i < len; i++) {
        if (slotKeyInt[arr[i]] === -2) return false;
        for (let j = i + 1; j < len; j++) {
          if (!pairOk(arr[i], arr[j])) return false;
        }
      }
      return true;
    };

    const canAddIdx = (arr, candIdx) => {
      if (slotKeyInt[candIdx] === -2) return false;
      for (let i = 0; i < arr.length; i++) {
        if (!pairOk(arr[i], candIdx)) return false;
      }
      return true;
    };

    return { pairOk, isLegalArr, canAddIdx };
  }

  // Optimizer matchup evaluator (separate from live Oa matchupScore2v2!):
  // Soft-caps 0x overkill, exposes 4x OHKO risk, weights 0.9x trainer foe damage & cumulative wild HP attrition.
  // Inlined single-pass evaluation (zero object allocation) + optional per-ally _evalCache for ref foes.
  function ugEvalMatchup(ally, foe, isGuard) {
    const eCache = !ally.status && !foe.status ? ally._evalCache : null;
    const refKey = foe._refKey;
    if (eCache && refKey !== undefined) {
      const cached = eCache.get(refKey);
      if (cached !== undefined) return cached;
    }

    const ca = ally.status ? { ...ally, status: null } : ally;
    const cb = foe.status ? { ...foe, status: null } : foe;

    // Direction A -> B (inlined single-pass bestMoveSingle + calcHit at 0.925 roll)
    let mvA, hitA;
    if (ca.id === 132) {
      mvA = bestMoveSingle(ca, cb);
      const effA = mvA.typeless ? 1 : typeEff(mvA.t, cb.types);
      hitA = effA > 0 ? calcHit(ca, cb, mvA, mvA.p, effA, false, 0.925) : 0;
    } else {
      const dmgA = ca.pool.dmg;
      const aAtk = ca.st.atk;
      const aSpa = ca.st.spa;
      const bDef = cb.st.def > 1 ? cb.st.def : 1;
      const bSpd = cb.st.spd > 1 ? cb.st.spd : 1;
      const pRatioA = aAtk / bDef;
      const sRatioA = aSpa / bSpd;
      const lvTermA = 2 * ca.level / 5 + 2;
      let bt0, bt1, fastB;
      if (cb.t0 !== undefined) {
        bt0 = cb.t0; bt1 = cb.t1; fastB = bt0 >= 0;
      } else {
        const dt = cb.types;
        const dLen = dt.length;
        bt0 = dLen > 0 ? TYPE_ID[dt[0]] : -1;
        bt1 = dLen === 2 ? TYPE_ID[dt[1]] : -1;
        fastB = dLen > 0 && dLen <= 2 && bt0 !== undefined && (dLen === 1 || bt1 !== undefined);
      }
      let bestA = null, bestScA = 0, bestEffA = 1;
      for (let i = 0; i < dmgA.length; i++) {
        const mv = dmgA[i];
        const eff = (fastB && mv.ti >= 0)
          ? (bt1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + bt0] * TYPE_MAT[mv.ti * TYPE_COUNT + bt1] : TYPE_MAT[mv.ti * TYPE_COUNT + bt0])
          : typeEff(mv.t, cb.types);
        if (eff === 0) continue;
        const sc = (lvTermA * mv.p * (mv.isPhys ? pRatioA : sRatioA) / 50 + 2) * (mv.a / 100) * mv.stabEnv * eff;
        if (sc > bestScA) { bestScA = sc; bestA = mv; bestEffA = eff; }
      }
      if (!bestA) { bestA = STRUGGLE; bestEffA = 1; }
      mvA = bestA;
      const isPA = bestA.isPhys;
      const baseA = lvTermA * bestA.p * (isPA ? aAtk : aSpa) / (isPA ? bDef : bSpd) / 50 + 2;
      const stabA = bestA.typeless ? 1 : bestA.stabEnv;
      hitA = Math.max(1, Math.floor(baseA * stabA * bestEffA * lvGapFast(ca.level, cb.level) * 0.925));
    }
    const dA = hitA > 0 ? hitA * (mvA.a / 100) : 0;
    const rawTKill = dA > 0 ? (cb.st.hp / dA) : 1000;
    const tKill = rawTKill > 1 ? rawTKill : 1;

    // Direction B -> A
    let mvB, hitB;
    if (cb.id === 132) {
      mvB = bestMoveSingle(cb, ca);
      const effB = mvB.typeless ? 1 : typeEff(mvB.t, ca.types);
      hitB = effB > 0 ? calcHit(cb, ca, mvB, mvB.p, effB, false, 0.925) : 0;
    } else {
      const dmgB = cb.pool.dmg;
      const bAtk = cb.st.atk;
      const bSpa = cb.st.spa;
      const aDef = ca.st.def > 1 ? ca.st.def : 1;
      const aSpd = ca.st.spd > 1 ? ca.st.spd : 1;
      const pRatioB = bAtk / aDef;
      const sRatioB = bSpa / aSpd;
      const lvTermB = 2 * cb.level / 5 + 2;
      let at0, at1, fastA;
      if (ca.t0 !== undefined) {
        at0 = ca.t0; at1 = ca.t1; fastA = at0 >= 0;
      } else {
        const dt = ca.types;
        const dLen = dt.length;
        at0 = dLen > 0 ? TYPE_ID[dt[0]] : -1;
        at1 = dLen === 2 ? TYPE_ID[dt[1]] : -1;
        fastA = dLen > 0 && dLen <= 2 && at0 !== undefined && (dLen === 1 || at1 !== undefined);
      }
      let bestB = null, bestScB = 0, bestEffB = 1;
      for (let i = 0; i < dmgB.length; i++) {
        const mv = dmgB[i];
        const eff = (fastA && mv.ti >= 0)
          ? (at1 >= 0 ? TYPE_MAT[mv.ti * TYPE_COUNT + at0] * TYPE_MAT[mv.ti * TYPE_COUNT + at1] : TYPE_MAT[mv.ti * TYPE_COUNT + at0])
          : typeEff(mv.t, ca.types);
        if (eff === 0) continue;
        const sc = (lvTermB * mv.p * (mv.isPhys ? pRatioB : sRatioB) / 50 + 2) * (mv.a / 100) * mv.stabEnv * eff;
        if (sc > bestScB) { bestScB = sc; bestB = mv; bestEffB = eff; }
      }
      if (!bestB) { bestB = STRUGGLE; bestEffB = 1; }
      mvB = bestB;
      const isPB = bestB.isPhys;
      const baseB = lvTermB * bestB.p * (isPB ? bAtk : bSpa) / (isPB ? aDef : aSpd) / 50 + 2;
      const stabB = bestB.typeless ? 1 : bestB.stabEnv;
      hitB = Math.max(1, Math.floor(baseB * stabB * bestEffB * lvGapFast(cb.level, ca.level) * 0.925));
    }
    const dB = hitB > 0 ? Math.max(1, Math.round(hitB * UG_FOE_DMG_SCALE)) * (mvB.a / 100) : 0;
    // Allow tDie down to 0.25 so 4x OHKOs are penalized much harder than 1x 2-hit KOs
    const caHp = ca.st.hp > 1 ? ca.st.hp : 1;
    const tDie = dB > 0 ? Math.max(0.25, ca.st.hp / dB) : 1000;

    const rawLog = Math.log2(tDie / tKill);
    const faster = ca.st.spe > cb.st.spe ? 1 : (ca.st.spe === cb.st.spe ? 0.5 : 0);
    const expHitsTaken = Math.max(0, Math.max(0.6, rawTKill) - faster * 0.85);
    const hpLostFrac = (expHitsTaken * dB) / caHp;
    const oneHitFrac = dB / caHp;

    let bonus = 0;
    if (mvA.dr > 0) bonus += mvA.dr * 1.2;
    if (mvA.st) {
      const sc = mvA.stCode;
      if (sc === 1 || sc === 3 || sc === 4 || sc === 5) {
        bonus += (mvA.stChance / 100) * 0.55;
      } else if (!sc) {
        const st = mvA.st[0];
        if (st === "burn" || st === "paralysis" || st === "freeze" || st === "sleep") {
          bonus += (mvA.st[1] / 100) * 0.55;
        }
      }
    }

    let result;
    if (isGuard) {
      const guardLog = rawLog > 1.5
        ? 1.5 + Math.tanh((rawLog - 1.5) / 2.0) * 1.1
        : (rawLog < 0 ? Math.max(-3.6, rawLog * 1.35) : rawLog);
      const guardPen = Math.min(1.2, hpLostFrac * 0.35) + (oneHitFrac > 0.75 ? (oneHitFrac - 0.75) * 1.2 : 0);
      result = Math.max(-4.2, guardLog - guardPen + bonus + (faster - 0.5) * 0.25);
    } else {
      const wildLog = rawLog > 1.5
        ? 1.5 + Math.tanh((rawLog - 1.5) / 2.0) * 1.2
        : (rawLog < 0 ? rawLog * 1.85 : rawLog);
      const wildPen = Math.min(4.2, hpLostFrac * 3.4) + (oneHitFrac > 0.60 ? (oneHitFrac - 0.60) * 2.8 : 0);
      result = wildLog - wildPen + bonus + (faster - 0.5) * 0.20;
    }

    if (eCache && refKey !== undefined) {
      if (eCache.size > 4096) eCache.clear();
      eCache.set(refKey, result);
    }
    return result;
  }

  function optimizeUndergroundSquad(themeKey, candidateSpecs, opts) {
    const canonTheme = normalizeUndergroundTheme(themeKey);
    const th = canonTheme ? ugThemePool(canonTheme, opts) : null;
    if (!th || !candidateSpecs || !candidateSpecs.length) return { squad: [], sim: null, ranked: [], matchups: [] };
    themeKey = canonTheme;
    const fromFloor = Math.max(1, Number(opts?.fromFloor) || 150);
    const megaUnlocked = opts?.megaUnlocked !== false;
    const kalosDone = opts?.kalosDone !== undefined ? Boolean(opts.kalosDone) : megaUnlocked;
    const remainingMegaStones = opts?.remainingMegaStones;
    const stoneDry = opts?.stoneDry;
    const arceusUnlocked = opts?.arceusUnlocked !== false;
    const remainingPlates = opts?.remainingPlates;
    const maxWildDex = th.maxWildDex;
    // Live v0.6.292 Underground EventTeam uses beingOf() + teamApart():
    // max 1 Mega per 3-mon squad, 1 Normal + 1 Shiny allowed (except SINGLE_FORMS), TEAM_APART enforced, unlimited Legendaries.
    const allowMultiMega = opts?.allowMultiMega === true;
    const allowDupSpecies = opts?.allowDupSpecies === true;
    const ignoreTeamApart = opts?.ignoreTeamApart === true;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const isNight = false;
    const defaultShinyBonus = opts?.defaultShinyBonus ?? 0.1;
    const ugCfg = settings.UNDERGROUND || UG || {};
    const frCfg = ugCfg.FOE_RANKS || { FROM: 100, EVERY: 50, AFTER: 0.01 };
    ugEnsureCacheConfig(hpBoost, ugCfg.RANK_STAT ?? 1.15, ugCfg.GUARD_MULT ?? 2, frCfg.FROM + (ugCfg.RANK_MAX ?? 5) * frCfg.EVERY, frCfg.AFTER ?? 0.01);

    // Stage 1: Score candidates against ALL theme guards (2x statMult) + stratified wilds at roster-calibrated refFloor
    const refFloor = opts?.refFloor || ugEstimateRefFloor(candidateSpecs, fromFloor);
    const ref = ugBuildThemeRefFoes(themeKey, fromFloor, { maxWildDex, refFloor, isNight });
    const foes = ref.foes;
    const weights = ref.weights;
    const nGuards = ref.nGuards;
    const nFoes = foes.length;

    const scored = [];
    const allyTplCache = new Map();
    const vsBySig = new Map();
    for (let idx = 0; idx < candidateSpecs.length; idx++) {
      const sp = candidateSpecs[idx];
      if (!sp || !TABLES.dex[sp.id]) continue;
      const a = ugGetOrBuildAllyTpl(sp, hpBoost, defaultShinyBonus);
      allyTplCache.set(idx, a);
      let cachedScore = vsBySig.get(a._sig);
      if (!cachedScore) {
        let score = 0;
        let wildScore = 0;
        const vsFoe = new Float64Array(nFoes);
        for (let fi = 0; fi < nFoes; fi++) {
          const sc = ugEvalMatchup(a, foes[fi].u, fi < nGuards);
          vsFoe[fi] = sc;
          const wsc = sc * weights[fi];
          score += wsc;
          if (fi >= nGuards) wildScore += wsc;
        }
        cachedScore = { score, wildScore, vsFoe };
        vsBySig.set(a._sig, cachedScore);
      }
      scored.push({ spec: sp, cacheIdx: idx, score: cachedScore.score, wildScore: cachedScore.wildScore, vsFoe: cachedScore.vsFoe });
    }
    scored.sort((a, b) => b.score - a.score);

    const ugLegalOpts = {
      underground: true,
      elite: false,
      allowMultiMega,
      allowDupSpecies,
      ignoreTeamApart,
      maxLeg: Infinity
    };

    // Shortlist diverse candidates: top-8 overall + top-5 wild-endurance + top-2 specialists for bottleneck guards
    const poolCap = Math.min(22, Math.max(8, Number(opts?.poolCap) || 18));
    const overallTake = Math.min(poolCap, 8);
    const pool = [];
    const poolMeta = [];
    const seenInst = new Set();
    const seenBeing = new Set();
    const spCounts = new Map();
    let megaInPool = 0;
    const shortlistKeyOf = (sp) => {
      if (ugLoan(sp)) return "loan:" + teamSlotKeyFast(sp, false, allowMultiMega);
      if (isMegaId(sp.id)) return `mega:${sp.id}:${sp.shiny ? 1 : 0}`;
      const sf = singleFormOf(sp.id);
      return sf !== null ? `sf:${sf}` : `${sp.shiny ? "s" : "n"}:${sp.id}`;
    };
    const tryAddPool = (entry, idxFallback, maxDupCopy) => {
      const sp = entry.spec;
      const instKey = sp.uid != null ? `u:${sp.uid}` : (sp._instanceKey != null ? `k:${sp._instanceKey}` : `idx:${entry.cacheIdx ?? idxFallback}`);
      if (seenInst.has(instKey)) return false;
      const sk = shortlistKeyOf(sp);
      if (allowDupSpecies) {
        const cnt = spCounts.get(sk) || 0;
        if (cnt >= maxDupCopy) return false;
        if (!allowMultiMega && isMegaId(sp.id) && megaInPool >= 4) return false;
        spCounts.set(sk, cnt + 1);
      } else {
        if (seenBeing.has(sk)) return false;
        if (!allowMultiMega && isMegaId(sp.id) && megaInPool >= 4) return false;
        seenBeing.add(sk);
      }
      if (isMegaId(sp.id)) megaInPool++;
      seenInst.add(instKey);
      pool.push(sp);
      poolMeta.push(entry);
      return true;
    };

    // Many high-rank offers must not crowd all owned teammates out of the shortlist.
    if (scored.some(x => ugLoan(x.spec))) {
      for (const entry of scored) {
        if (!ugLoan(entry.spec)) tryAddPool(entry, entry.cacheIdx, 2);
        if (pool.length >= 4) break;
      }
    }
    // 1) Top overall solo performers
    for (let idx = 0; idx < scored.length && pool.length < overallTake; idx++) {
      tryAddPool(scored[idx], idx, 2);
    }
    // 2) Top wild-attrition endurance specialists (ensures all-resist anchors enter Stage 2!)
    const nWildsRef = Math.max(1, nFoes - nGuards);
    if (pool.length < poolCap && nGuards < nFoes) {
      const byWild = scored.slice().sort((a, b) => b.wildScore - a.wildScore);
      let addedWild = 0;
      for (let idx = 0; idx < byWild.length && pool.length < poolCap && addedWild < 5; idx++) {
        if (tryAddPool(byWild[idx], byWild[idx].cacheIdx, 2)) addedWild++;
      }
    }
    // 3) Top specialists per guard across ALL guards (bottleneck guards with curBest < 0.5 get 2 specialists!)
    if (pool.length < poolCap && nGuards > 0) {
      const guardOrder = Array.from({ length: nGuards }, (_, gi) => {
        let curBest = -1e18;
        for (let pi = 0; pi < poolMeta.length; pi++) {
          if (poolMeta[pi].vsFoe[gi] > curBest) curBest = poolMeta[pi].vsFoe[gi];
        }
        return { gi, curBest };
      }).sort((a, b) => a.curBest - b.curBest);
      for (let gIdx = 0; gIdx < guardOrder.length && pool.length < poolCap; gIdx++) {
        const { gi, curBest } = guardOrder[gIdx];
        const want = curBest < 0.5 ? 2 : 1;
        for (let pick = 0; pick < want && pool.length < poolCap; pick++) {
          let bestEntry = null;
          let bestVal = -1e18;
          for (let idx = 0; idx < scored.length; idx++) {
            const entry = scored[idx];
            const sp = entry.spec;
            const instKey = sp.uid != null ? `u:${sp.uid}` : (sp._instanceKey != null ? `k:${sp._instanceKey}` : `idx:${entry.cacheIdx}`);
            if (seenInst.has(instKey)) continue;
            const sk = shortlistKeyOf(sp);
            if (!allowDupSpecies && seenBeing.has(sk)) continue;
            if (!allowMultiMega && isMegaId(sp.id) && megaInPool >= 4) continue;
            const v = entry.vsFoe[gi] + (entry.wildScore / nWildsRef) * 0.45;
            if (v > bestVal) {
              bestVal = v;
              bestEntry = entry;
            }
          }
          if (bestEntry) tryAddPool(bestEntry, bestEntry.cacheIdx, 2);
          else break;
        }
      }
    }
    // 4) Backfill remaining slots from overall ranking
    for (let idx = 0; idx < scored.length && pool.length < poolCap; idx++) {
      tryAddPool(scored[idx], idx, allowDupSpecies ? 3 : 1);
    }

    const simCommonOpts = {
      fromFloor,
      maxWildDex,
      megaUnlocked,
      kalosDone,
      remainingMegaStones,
      stoneDry,
      arceusUnlocked,
      remainingPlates,
      isNight,
      defaultShinyBonus,
      paired: true,
      _allyTplCache: allyTplCache
    };

    let bestSquad = [];
    if (pool.length <= 3) {
      for (let i = 0; i < pool.length; i++) {
        if (isLegalAddition(bestSquad, pool[i], ugLegalOpts)) bestSquad.push(pool[i]);
      }
    } else {
      const poolLegal = ugBuildLegalHelper(pool, ugLegalOpts);
      const poolProxies = pool.map((sp, pi) => ({ ...sp, _batchCacheKey: poolMeta[pi].cacheIdx }));
      // Stage 2: Score all legal 3-mon combos by guard mastery + worst-guard bottleneck + wild backup attrition,
      // then simulate top combos with CRN and shared caches.
      const rankedCombos = [];
      for (let i = 0; i < pool.length; i++) {
        const vi = poolMeta[i].vsFoe;
        for (let j = i + 1; j < pool.length; j++) {
          if (!poolLegal.pairOk(i, j)) continue;
          const vj = poolMeta[j].vsFoe;
          for (let k = j + 1; k < pool.length; k++) {
            if (!poolLegal.pairOk(i, k) || !poolLegal.pairOk(j, k)) continue;
            let cov = 0;
            let worstGuardBest = Infinity;
            const vk = poolMeta[k].vsFoe;
            for (let fi = 0; fi < nFoes; fi++) {
              const a = vi[fi], b = vj[fi], d = vk[fi];
              let bestV, secondV;
              if (a >= b && a >= d) { bestV = a; secondV = b >= d ? b : d; }
              else if (b >= a && b >= d) { bestV = b; secondV = a >= d ? a : d; }
              else { bestV = d; secondV = a >= b ? a : b; }
              if (fi < nGuards) {
                const effBest = bestV > 0.8 ? 0.8 + Math.tanh((bestV - 0.8) / 1.5) * 0.6 : bestV;
                cov += (effBest * 0.88 + secondV * 0.12) * weights[fi];
                if (bestV < worstGuardBest) worstGuardBest = bestV;
              } else {
                const avgV = (a + b + d) / 3;
                cov += (bestV * 0.50 + avgV * 0.50) * weights[fi];
              }
            }
            if (nGuards > 0 && Number.isFinite(worstGuardBest)) {
              cov += worstGuardBest < 0 ? worstGuardBest * 5.0 : Math.min(1.5, worstGuardBest) * 1.5;
            }
            rankedCombos.push({
              c: [pool[i], pool[j], pool[k]],
              proxies: [poolProxies[i], poolProxies[j], poolProxies[k]],
              cov
            });
          }
        }
      }
      rankedCombos.sort((a, b) => b.cov - a.cov);
      const topCombos = rankedCombos.slice(0, Math.min(12, rankedCombos.length));
      const screenRuns = Math.min(8, Math.max(3, Number(opts?.screenRuns) || 4));
      const sharedSeed = (themeKey.charCodeAt(0) * 9973 + fromFloor * 131) >>> 0;
      const screened = [];
      for (let ci = 0; ci < topCombos.length; ci++) {
        const item = topCombos[ci];
        const s = simulateUndergroundSquad(themeKey, item.proxies, screenRuns, { ...simCommonOpts, seed: sharedSeed });
        // Primary: shardEq & riskScore (0.9*avgFloor + 0.1*p20); tie-break: avgFloor, sph
        const risk = s.riskScore ?? s.avgFloor;
        const metric = s.shardEq * 1000 + risk * 10 + s.avgFloor * 2 + s.sph * 0.01;
        screened.push({ item, s, metric });
      }
      screened.sort((a, b) => {
        const closeShard = Math.abs(a.s.shardEq - b.s.shardEq) <= Math.max(5, Math.max(a.s.shardEq, b.s.shardEq) * 0.005);
        if (closeShard) {
          const rDiff = (b.s.riskScore ?? b.s.avgFloor) - (a.s.riskScore ?? a.s.avgFloor);
          if (Math.abs(rDiff) > 1e-9) return rDiff;
        }
        return b.metric - a.metric;
      });
      // Re-verify top 3 finalists at full runs with shared CRN seed to eliminate screening variance
      const finalRuns = Math.max(4, Number(opts?.runs) || 16);
      const finalSeed = (themeKey.charCodeAt(0) * 15973 + fromFloor * 257 + finalRuns * 37) >>> 0;
      const finalists = screened.slice(0, Math.min(3, screened.length));
      const finalEval = [];
      for (let fi = 0; fi < finalists.length; fi++) {
        const fItem = finalists[fi].item;
        const fSim = simulateUndergroundSquad(themeKey, fItem.proxies, finalRuns, { ...simCommonOpts, seed: finalSeed, trackStats: Boolean(opts?.trackStats) });
        const fRisk = fSim.riskScore ?? fSim.avgFloor;
        const fMetric = fSim.shardEq * 1000 + fRisk * 10 + fSim.avgFloor * 2 + fSim.sph * 0.01;
        finalEval.push({ item: fItem, sim: fSim, risk: fRisk, metric: fMetric });
      }
      const cmpFinal = (a, b) => {
        if (Math.abs(a.sim.shardEq - b.sim.shardEq) <= Math.max(5, Math.max(a.sim.shardEq, b.sim.shardEq) * 0.005)) {
          if (Math.abs(a.risk - b.risk) > 1e-9) return b.risk - a.risk;
        }
        return b.metric - a.metric;
      };
      finalEval.sort(cmpFinal);
      // When top-2 finalists are within 2% shardEq at small N, run a paired CRN tie-break to prevent finalist coin-flip noise
      if (finalEval.length >= 2 && finalRuns < 32) {
        const top1 = finalEval[0];
        const top2 = finalEval[1];
        if (Math.abs(top1.sim.shardEq - top2.sim.shardEq) <= Math.max(80, Math.max(top1.sim.shardEq, top2.sim.shardEq) * 0.02)) {
          const tieRuns = Math.max(finalRuns * 2, 36);
          const tieSeed = (finalSeed ^ 0x9e3779b9) >>> 0;
          const tiePair = [top1.item, top2.item].map((fItem) => {
            const tSim = simulateUndergroundSquad(themeKey, fItem.proxies, tieRuns, { ...simCommonOpts, seed: tieSeed, trackStats: Boolean(opts?.trackStats) });
            const tRisk = tSim.riskScore ?? tSim.avgFloor;
            const tMetric = tSim.shardEq * 1000 + tRisk * 10 + tSim.avgFloor * 2 + tSim.sph * 0.01;
            return { item: fItem, sim: tSim, risk: tRisk, metric: tMetric };
          });
          tiePair.sort(cmpFinal);
          finalEval[0] = tiePair[0];
        }
      }
      let bestFinalSim = finalEval[0]?.sim || null;
      if (finalEval[0]) bestSquad = finalEval[0].item.c;
      if (!bestSquad.length) {
        for (let i = 0; i < pool.length && bestSquad.length < 3; i++) {
          if (isLegalAddition(bestSquad, pool[i], ugLegalOpts)) bestSquad.push(pool[i]);
        }
      }
      if (bestFinalSim) {
        const matchups = bestSquad.map((sp) => getUndergroundMatchupSummary(sp, themeKey, { maxWildDex }));
        return { squad: bestSquad, sim: bestFinalSim, ranked: scored.slice(0, 12), matchups };
      }
    }

    const finalProxies = bestSquad.map((sp) => {
      const hit = poolMeta.find((m) => m.spec === sp);
      return hit ? { ...sp, _batchCacheKey: hit.cacheIdx } : sp;
    });
    const sim = simulateUndergroundSquad(themeKey, finalProxies, opts?.runs || 16, { ...simCommonOpts, trackStats: Boolean(opts?.trackStats) });
    const matchups = bestSquad.map((sp) => getUndergroundMatchupSummary(sp, themeKey, { maxWildDex }));
    return { squad: bestSquad, sim, ranked: scored.slice(0, 12), matchups };
  }

  // =========================================================
  // v0.6.292 Underground Global Multi-Squad x Multi-Theme Joint Coordinator
  // =========================================================
  const UG_THEME_REF_CACHE = new Map();
  let _ugRefCfgSig = "";

  function ugBuildThemeRefFoes(themeKey, fromFloor, opts) {
    const canon = normalizeUndergroundTheme(themeKey);
    const th = canon ? ugThemePool(canon, opts) : null;
    if (!th) return null;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const guardMult = settings.UNDERGROUND?.GUARD_MULT ?? 2;
    const rankStat = settings.UNDERGROUND?.RANK_STAT ?? 1.15;
    const cfgSig = `${hpBoost}|${guardMult}|${rankStat}`;
    if (cfgSig !== _ugRefCfgSig) {
      _ugRefCfgSig = cfgSig;
      UG_THEME_REF_CACHE.clear();
    }
    const isNight = false;
    const refFloor = opts?.refFloor || ugEstimateRefFloor(opts?.specs, fromFloor);
    const ck = `${canon}|${th.maxWildDex}|${refFloor}`;
    const hit = UG_THEME_REF_CACHE.get(ck);
    if (hit) return hit;

    const refLv = ugFoeLevel(refFloor);
    const refMult = ugStatMult(refFloor);
    const refRank = ugFoeRank(refFloor, true, () => 0.5);
    const wildRank = ugFoeRank(refFloor, false, () => 0.5);
    const wildTarget = 26;
    let wildSample;
    if (th.wild.length <= wildTarget) {
      wildSample = th.wild.slice();
    } else {
      wildSample = [];
      for (let i = 0; i < wildTarget; i++) {
        wildSample.push(th.wild[Math.floor((i * th.wild.length) / wildTarget)]);
      }
    }
    const wildW = (18 * 1.2) / Math.max(1, wildSample.length);
    const foes = new Array(th.guard.length + wildSample.length);
    const weights = new Float64Array(foes.length);
    const refFloorKeyBase = refFloor * 262144;
    let idx = 0;
    for (let i = 0; i < th.guard.length; i++) {
      const id = th.guard[i];
      const types = TABLES.dex[id].t;
      const meta = getDexTypeMeta(id, types);
      foes[idx] = {
        isGuard: true,
        u: {
          _refKey: refFloorKeyBase + id * 2 + 1,
          id,
          level: refLv,
          rank: refRank,
          hpMult: hpBoost,
          statMult: refMult * guardMult,
          types,
          t0: meta.t0,
          t1: meta.t1,
          typeMask: meta.typeMask,
          st: computeStats({ id, level: refLv, rank: refRank, shiny: false, hpMult: hpBoost, statMult: refMult * guardMult }),
          pool: buildMovePool(id, refLv, null, isNight),
          status: null
        },
        w: 2.0
      };
      weights[idx] = 2.0;
      idx++;
    }
    for (let i = 0; i < wildSample.length; i++) {
      const id = wildSample[i];
      const types = TABLES.dex[id].t;
      const meta = getDexTypeMeta(id, types);
      foes[idx] = {
        isGuard: false,
        u: {
          _refKey: refFloorKeyBase + id * 2,
          id,
          level: refLv,
          rank: wildRank,
          hpMult: hpBoost,
          statMult: refMult,
          types,
          t0: meta.t0,
          t1: meta.t1,
          typeMask: meta.typeMask,
          st: computeStats({ id, level: refLv, rank: wildRank, shiny: false, hpMult: hpBoost, statMult: refMult }),
          pool: buildMovePool(id, refLv, null, isNight),
          status: null
        },
        w: wildW
      };
      weights[idx] = wildW;
      idx++;
    }
    let weightSum = 0;
    for (let i = 0; i < weights.length; i++) weightSum += weights[i];
    const out = { th, foes, weights, nGuards: th.guard.length, weightSum, refFloor };
    if (UG_THEME_REF_CACHE.size > 512) UG_THEME_REF_CACHE.clear();
    UG_THEME_REF_CACHE.set(ck, out);
    return out;
  }

  function scoreUndergroundMon(spec, themeKey, opts) {
    if (!spec || !TABLES.dex[spec.id]) return null;
    const canon = normalizeUndergroundTheme(themeKey);
    if (!canon) return null;
    const fromFloor = Math.max(1, Number(opts?.fromFloor) || 150);
    const isNight = false;
    const defaultShinyBonus = opts?.defaultShinyBonus ?? 0.1;
    const ref = opts?._themeRef || ugBuildThemeRefFoes(canon, fromFloor, { ...(opts || {}), specs: [spec], isNight });
    if (!ref) return null;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const unit = opts?._unit || ugGetOrBuildAllyTpl(spec, hpBoost, defaultShinyBonus);
    const foes = ref.foes;
    const weights = ref.weights;
    const nGuards = ref.nGuards;
    const vsFoe = new Float64Array(foes.length);
    let score = 0;
    for (let fi = 0; fi < foes.length; fi++) {
      const sc = ugEvalMatchup(unit, foes[fi].u, fi < nGuards);
      vsFoe[fi] = sc;
      score += sc * (weights ? weights[fi] : foes[fi].w);
    }
    return { theme: canon, spec, score, avgScore: ref.weightSum ? score / ref.weightSum : 0, vsFoe, refFloor: ref.refFloor };
  }

  function ugEnsureGuardEff(v, nGuards) {
    let ge = v._ge;
    if (ge !== undefined) return ge;
    ge = new Float64Array(nGuards);
    for (let i = 0; i < nGuards; i++) {
      const x = v[i];
      ge[i] = x > 0.8 ? 0.8 + Math.tanh((x - 0.8) / 1.5) * 0.6 : x;
    }
    v._ge = ge;
    return ge;
  }

  function ugCoverageScore(memberIndices, themeIdx, vsFoeMat, themeRefs) {
    const len = memberIndices.length;
    if (!len) return -1e9;
    const ref = themeRefs[themeIdx];
    const weights = ref.weights;
    const foes = ref.foes;
    const nGuards = ref.nGuards || 0;
    const nFoes = foes.length;
    let cov = 0;
    let worstGuardBest = Infinity;
    if (len === 3) {
      const v0 = vsFoeMat[memberIndices[0]][themeIdx];
      const v1 = vsFoeMat[memberIndices[1]][themeIdx];
      const v2 = vsFoeMat[memberIndices[2]][themeIdx];
      const e0 = nGuards > 0 ? (v0._ge || ugEnsureGuardEff(v0, nGuards)) : null;
      const e1 = nGuards > 0 ? (v1._ge || ugEnsureGuardEff(v1, nGuards)) : null;
      const e2 = nGuards > 0 ? (v2._ge || ugEnsureGuardEff(v2, nGuards)) : null;
      for (let fi = 0; fi < nGuards; fi++) {
        const a = v0[fi], b = v1[fi], c = v2[fi];
        let bestV, effBest, secondV;
        if (a >= b && a >= c) { bestV = a; effBest = e0[fi]; secondV = b >= c ? b : c; }
        else if (b >= a && b >= c) { bestV = b; effBest = e1[fi]; secondV = a >= c ? a : c; }
        else { bestV = c; effBest = e2[fi]; secondV = a >= b ? a : b; }
        cov += (effBest * 0.88 + secondV * 0.12) * weights[fi];
        if (bestV < worstGuardBest) worstGuardBest = bestV;
      }
      for (let fi = nGuards; fi < nFoes; fi++) {
        const a = v0[fi], b = v1[fi], c = v2[fi];
        const bestV = a >= b ? (a >= c ? a : c) : (b >= c ? b : c);
        const avgV = (a + b + c) / 3;
        cov += (bestV * 0.50 + avgV * 0.50) * weights[fi];
      }
    } else {
      for (let fi = 0; fi < nFoes; fi++) {
        let bestV = -1e9;
        let secondV = -1e9;
        let sumV = 0;
        for (let m = 0; m < len; m++) {
          const v = vsFoeMat[memberIndices[m]][themeIdx][fi];
          if (v > bestV) { secondV = bestV; bestV = v; }
          else if (v > secondV) { secondV = v; }
          sumV += v;
        }
        const avgV = sumV / len;
        const w = weights ? weights[fi] : foes[fi].w;
        if (fi < nGuards) {
          const sec = len > 1 ? secondV : bestV;
          const effBest = bestV > 0.8 ? 0.8 + Math.tanh((bestV - 0.8) / 1.5) * 0.6 : bestV;
          cov += (effBest * 0.88 + sec * 0.12) * w;
          if (bestV < worstGuardBest) worstGuardBest = bestV;
        } else {
          cov += (bestV * 0.50 + avgV * 0.50) * w;
        }
      }
    }
    if (nGuards > 0 && Number.isFinite(worstGuardBest)) {
      cov += worstGuardBest < 0 ? worstGuardBest * 5.0 : Math.min(1.5, worstGuardBest) * 1.5;
    }
    return cov;
  }

  // Exact Min-Cost Max-Flow (SPFA) for globally optimal disjoint K-squad x squadSize assignment
  // Enforces v0.6.40 godRest: at most 1 normal Arceus form and 1 shiny Arceus form across all squads.
  function ugSolveMinCostAssignment(squadThemeIndices, squadSize, poolIndices, rawScoreMat, specs, ugLegalOpts, legalHelper) {
    const K = squadThemeIndices.length;
    const N = poolIndices.length;
    const godGroupIdx = new Map();
    const candGodGroup = new Int8Array(N).fill(-1);
    for (let i = 0; i < N; i++) {
      const gk = ugGodGroupKey(specs[poolIndices[i]]);
      if (gk) {
        let gid = godGroupIdx.get(gk);
        if (gid === undefined) {
          gid = godGroupIdx.size;
          godGroupIdx.set(gk, gid);
        }
        candGodGroup[i] = gid;
      }
    }
    const numGodGroups = godGroupIdx.size;
    const SRC = 0;
    const CAND_OFF = 1;
    const SQ_OFF = 1 + N;
    const SNK = SQ_OFF + K;
    const GRP_OFF = SNK + 1;
    const V = GRP_OFF + numGodGroups;
    const adj = Array.from({ length: V }, () => []);
    const addEdge = (u, v, cap, cost) => {
      const fwd = { to: v, rev: adj[v].length, cap, cost };
      const bwd = { to: u, rev: adj[u].length, cap: 0, cost: -cost };
      adj[u].push(fwd);
      adj[v].push(bwd);
    };

    for (let g = 0; g < numGodGroups; g++) {
      addEdge(SRC, GRP_OFF + g, 1, 0);
    }
    for (let i = 0; i < N; i++) {
      if (candGodGroup[i] >= 0) {
        addEdge(GRP_OFF + candGodGroup[i], CAND_OFF + i, 1, 0);
      } else {
        addEdge(SRC, CAND_OFF + i, 1, 0);
      }
      const ci = poolIndices[i];
      for (let q = 0; q < K; q++) {
        const ti = squadThemeIndices[q];
        // Integer scaled cost avoids floating-point SPFA rounding drift
        const cost = -Math.round((rawScoreMat[ci][ti] || 0) * 1000);
        addEdge(CAND_OFF + i, SQ_OFF + q, 1, cost);
      }
    }
    for (let q = 0; q < K; q++) {
      addEdge(SQ_OFF + q, SNK, squadSize, 0);
    }

    const totalNeed = Math.min(N, K * squadSize);
    const dist = new Int32Array(V);
    const parentV = new Int32Array(V);
    const parentE = new Int32Array(V);
    const inQ = new Uint8Array(V);
    const INF = 0x3fffffff;
    const queue = [];

    let pushed = 0;
    while (pushed < totalNeed) {
      dist.fill(INF);
      inQ.fill(0);
      dist[SRC] = 0;
      queue.length = 0;
      queue.push(SRC);
      inQ[SRC] = 1;
      for (let head = 0; head < queue.length; head++) {
        const u = queue[head];
        inQ[u] = 0;
        const du = dist[u];
        const edges = adj[u];
        for (let ei = 0; ei < edges.length; ei++) {
          const e = edges[ei];
          if (e.cap <= 0) continue;
          const nd = du + e.cost;
          if (nd < dist[e.to]) {
            dist[e.to] = nd;
            parentV[e.to] = u;
            parentE[e.to] = ei;
            if (!inQ[e.to]) {
              inQ[e.to] = 1;
              queue.push(e.to);
            }
          }
        }
      }
      if (dist[SNK] >= INF) break;
      let v = SNK;
      while (v !== SRC) {
        const u = parentV[v];
        const e = adj[u][parentE[v]];
        e.cap -= 1;
        adj[v][e.rev].cap += 1;
        v = u;
      }
      pushed += 1;
    }

    const squads = Array.from({ length: K }, () => []);
    for (let i = 0; i < N; i++) {
      const edges = adj[CAND_OFF + i];
      for (let ei = 0; ei < edges.length; ei++) {
        const e = edges[ei];
        if (e.to >= SQ_OFF && e.to < SNK && e.cap === 0) {
          squads[e.to - SQ_OFF].push(poolIndices[i]);
          break;
        }
      }
    }

    const canAdd = legalHelper
      ? legalHelper.canAddIdx
      : (arr, ci) => isLegalAddition(arr.map((x) => specs[x]), specs[ci], ugLegalOpts);

    // Repair any rare intra-squad legality conflict or same-shiny Arceus godRest conflict
    const usedSet = new Set();
    const usedGod = new Set();
    for (let q = 0; q < K; q++) {
      const clean = [];
      for (let i = 0; i < squads[q].length; i++) {
        const ci = squads[q][i];
        const gk = ugGodGroupKey(specs[ci]);
        if (!usedSet.has(ci) && (!gk || !usedGod.has(gk)) && canAdd(clean, ci)) {
          clean.push(ci);
          usedSet.add(ci);
          if (gk) usedGod.add(gk);
        }
      }
      squads[q] = clean;
    }
    for (let q = 0; q < K; q++) {
      const ti = squadThemeIndices[q];
      while (squads[q].length < squadSize) {
        let bestCi = -1;
        let bestSc = -1e18;
        const curSq = squads[q];
        for (let i = 0; i < N; i++) {
          const ci = poolIndices[i];
          if (usedSet.has(ci)) continue;
          const gk = ugGodGroupKey(specs[ci]);
          if (gk && usedGod.has(gk)) continue;
          if (!canAdd(curSq, ci)) continue;
          const sc = rawScoreMat[ci][ti];
          if (sc > bestSc) {
            bestSc = sc;
            bestCi = ci;
          }
        }
        if (bestCi !== -1) {
          squads[q].push(bestCi);
          usedSet.add(bestCi);
          const bgk = ugGodGroupKey(specs[bestCi]);
          if (bgk) usedGod.add(bgk);
          continue;
        }
        // Fallback: borrow a legal member from another squad and replace it with an unused candidate
        let repaired = false;
        for (let i = 0; i < N && !repaired; i++) {
          const unusedCi = poolIndices[i];
          if (usedSet.has(unusedCi)) continue;
          const ugk = ugGodGroupKey(specs[unusedCi]);
          if (ugk && usedGod.has(ugk)) continue;
          for (let q2 = 0; q2 < K && !repaired; q2++) {
            if (q2 === q) continue;
            for (let j = 0; j < squads[q2].length && !repaired; j++) {
              const donorCi = squads[q2][j];
              if (!canAdd(curSq, donorCi)) continue;
              const otherWithout = squads[q2].filter((_, idx) => idx !== j);
              if (!canAdd(otherWithout, unusedCi)) continue;
              squads[q2][j] = unusedCi;
              squads[q].push(donorCi);
              usedSet.add(unusedCi);
              if (ugk) usedGod.add(ugk);
              repaired = true;
            }
          }
        }
        if (!repaired) break;
      }
    }
    return squads;
  }

  // Fast analytical Oa autoSwitch coverage 2-opt (cross-squad swaps + bench replacements)
  function ugRefineAnalytical(squads, squadThemeIndices, poolIndices, vsFoeMat, themeRefs, specs, ugLegalOpts, legalHelper) {
    const K = squads.length;
    const isLegalIdxSquad = legalHelper
      ? legalHelper.isLegalArr
      : (arr) => {
          const built = [];
          for (let i = 0; i < arr.length; i++) {
            const sp = specs[arr[i]];
            if (!isLegalAddition(built, sp, ugLegalOpts)) return false;
            built.push(sp);
          }
          return true;
        };
    const usedSet = new Set();
    const usedGod = new Set();
    const covs = new Float64Array(K);
    for (let q = 0; q < K; q++) {
      for (let i = 0; i < squads[q].length; i++) {
        const ci = squads[q][i];
        usedSet.add(ci);
        const gk = ugGodGroupKey(specs[ci]);
        if (gk) usedGod.add(gk);
      }
      covs[q] = ugCoverageScore(squads[q], squadThemeIndices[q], vsFoeMat, themeRefs);
    }

    for (let iter = 0; iter < 5; iter++) {
      let improved = false;
      // 1. Cross-squad 1-for-1 swaps
      for (let q1 = 0; q1 < K; q1++) {
        for (let q2 = q1 + 1; q2 < K; q2++) {
          const s1 = squads[q1];
          const s2 = squads[q2];
          const t1 = squadThemeIndices[q1];
          const t2 = squadThemeIndices[q2];
          for (let i = 0; i < s1.length; i++) {
            for (let j = 0; j < s2.length; j++) {
              const a = s1[i], b = s2[j];
              s1[i] = b;
              s2[j] = a;
              if (isLegalIdxSquad(s1) && isLegalIdxSquad(s2)) {
                const nc1 = ugCoverageScore(s1, t1, vsFoeMat, themeRefs);
                const nc2 = ugCoverageScore(s2, t2, vsFoeMat, themeRefs);
                if (nc1 + nc2 > covs[q1] + covs[q2] + 1e-6) {
                  covs[q1] = nc1;
                  covs[q2] = nc2;
                  improved = true;
                  continue;
                }
              }
              s1[i] = a;
              s2[j] = b;
            }
          }
        }
      }
      // 2. Bench-to-squad replacements (preserving v0.6.40 same-shiny Arceus godRest uniqueness)
      for (let q = 0; q < K; q++) {
        const s = squads[q];
        const ti = squadThemeIndices[q];
        for (let i = 0; i < s.length; i++) {
          const orig = s[i];
          const origGk = ugGodGroupKey(specs[orig]);
          let bestB = -1;
          let bestCov = covs[q] + 1e-6;
          for (let p = 0; p < poolIndices.length; p++) {
            const ci = poolIndices[p];
            if (usedSet.has(ci)) continue;
            const cGk = ugGodGroupKey(specs[ci]);
            if (cGk && cGk !== origGk && usedGod.has(cGk)) continue;
            s[i] = ci;
            if (isLegalIdxSquad(s)) {
              const nc = ugCoverageScore(s, ti, vsFoeMat, themeRefs);
              if (nc > bestCov) {
                bestCov = nc;
                bestB = ci;
              }
            }
          }
          if (bestB !== -1) {
            s[i] = bestB;
            usedSet.delete(orig);
            usedSet.add(bestB);
            if (origGk) usedGod.delete(origGk);
            const newGk = ugGodGroupKey(specs[bestB]);
            if (newGk) usedGod.add(newGk);
            covs[q] = bestCov;
            improved = true;
          } else {
            s[i] = orig;
          }
        }
      }
      if (!improved) break;
    }
    return { squads, covs };
  }

  function optimizeUndergroundBatch(candidateSpecs, opts) {
    const validObj = new Set(["balanced", "loot", "floor", "sph"]);
    const objective = validObj.has(opts?.objective) ? opts.objective : "balanced";
    const fromFloor = Math.max(1, Number(opts?.fromFloor) || 150);
    const megaUnlocked = opts?.megaUnlocked !== false;
    const kalosDone = opts?.kalosDone !== undefined ? Boolean(opts.kalosDone) : megaUnlocked;
    const remainingMegaStones = (opts?.remainingMegaStones !== undefined && opts?.remainingMegaStones !== null)
      ? Math.max(0, Math.floor(Number(opts.remainingMegaStones) || 0))
      : 6;
    const stoneDry = Math.max(0, Math.floor(Number(opts?.stoneDry) || 0));
    const arceusUnlocked = opts?.arceusUnlocked !== false;
    const remainingPlates = (opts?.remainingPlates !== undefined && opts?.remainingPlates !== null)
      ? Math.max(0, Math.min(17, Math.floor(Number(opts.remainingPlates) || 0)))
      : 17;
    const maxWildDex = ugMaxWildDex(opts);
    // Live v0.6.40 Underground EventTeam enforces beingOf() + teamApart() per squad + godRest across slots/day:
    // max 1 Mega per 3-mon squad, 1 Normal + 1 Shiny allowed (except SINGLE_FORMS), TEAM_APART enforced, max 1 same-shiny Arceus per day.
    const allowMultiMega = opts?.allowMultiMega === true;
    const allowDupSpecies = opts?.allowDupSpecies === true;
    const ignoreTeamApart = opts?.ignoreTeamApart === true;
    const finalRuns = Math.max(4, Math.min(40, Math.floor(Number(opts?.runs || 16))));

    // Optional excludeUids (e.g. under.used + currently mining mons in active bays) & godRest excluded groups
    const excludeUidSet = new Set();
    if (opts?.excludeUids) {
      const iter = opts.excludeUids instanceof Set
        ? opts.excludeUids
        : (Array.isArray(opts.excludeUids) ? opts.excludeUids : Object.keys(opts.excludeUids));
      for (const uid of iter) {
        if (uid != null && uid !== "") excludeUidSet.add(String(uid));
      }
    }
    const excludedGodGroups = new Set();
    if (opts?.excludeGodGroups) {
      const iter = opts.excludeGodGroups instanceof Set
        ? opts.excludeGodGroups
        : (Array.isArray(opts.excludeGodGroups) ? opts.excludeGodGroups : Object.keys(opts.excludeGodGroups));
      for (const gk of iter) {
        if (gk) excludedGodGroups.add(String(gk));
      }
    }

    // Optional bay-locked mode via assignedBays (or assignedThemes):
    // Locks squad i strictly to assignedBays[i].theme (preserving bay index) and optimizes jointly across those exact bays.
    const rawAssigned = Array.isArray(opts?.assignedBays)
      ? opts.assignedBays
      : (Array.isArray(opts?.assignedThemes) ? opts.assignedThemes.map((t, i) => ({ bay: i, theme: t })) : null);
    const hasAssignedInput = Array.isArray(rawAssigned) && rawAssigned.length > 0;
    const lockedBaysAll = [];
    if (hasAssignedInput) {
      for (let i = 0; i < rawAssigned.length && lockedBaysAll.length < 4; i++) {
        const item = rawAssigned[i];
        const rawTh = typeof item === "string" ? item : item?.theme;
        const canon = normalizeUndergroundTheme(rawTh);
        if (!canon) continue;
        const bayNum = (item && typeof item === "object" && item.bay !== undefined && item.bay !== null && Number.isFinite(Number(item.bay)))
          ? Math.trunc(Number(item.bay))
          : i;
        lockedBaysAll.push({ bay: bayNum, theme: canon, rawTheme: rawTh || canon });
      }
    }
    const isBayLocked = hasAssignedInput;

    const allowDuplicateThemes = isBayLocked
      ? (new Set(lockedBaysAll.map((b) => b.theme)).size < lockedBaysAll.length)
      : (opts?.allowDuplicateThemes !== undefined ? Boolean(opts.allowDuplicateThemes) : UG_ALLOW_DUP_THEMES);
    const requestedSquadCount = isBayLocked
      ? Math.min(4, Math.max(1, lockedBaysAll.length || rawAssigned.length))
      : Math.min(4, Math.max(1, Math.floor(Number(opts?.squadCount ?? 4) || 4)));

    // Preserve locked bay order. Free selections use the canonical theme order.
    let allowedThemes;
    if (isBayLocked) {
      const seenT = new Set();
      allowedThemes = [];
      for (let i = 0; i < lockedBaysAll.length; i++) {
        const th = lockedBaysAll[i].theme;
        if (!seenT.has(th)) {
          seenT.add(th);
          allowedThemes.push(th);
        }
      }
    } else if (Array.isArray(opts?.allowedThemes)) {
      const selected = new Set(opts.allowedThemes.map(theme => normalizeUndergroundTheme(theme)));
      allowedThemes = UG_THEMES.filter(theme => selected.has(theme));
    } else {
      allowedThemes = [...UG_THEMES];
    }
    const allowedSet = new Set(allowedThemes);

    // Pre-scan excluded UIDs to propagate v0.6.40 godRest same-shiny Arceus daily/active-slot lock
    const rawList = Array.isArray(candidateSpecs) ? candidateSpecs : [];
    if (excludeUidSet.size > 0) {
      for (let i = 0; i < rawList.length; i++) {
        const sp = rawList[i];
        if (!sp || !isArceusId(sp.id)) continue;
        const rawUid = sp.uid != null
          ? String(sp.uid)
          : (typeof sp._instanceKey === "string" && sp._instanceKey.startsWith("uid:") ? sp._instanceKey.slice(4) : "");
        if (rawUid && excludeUidSet.has(rawUid)) {
          const gk = ugGodGroupKey(sp);
          if (gk) excludedGodGroups.add(gk);
        }
      }
    }

    // Deduplicate candidate individuals while preserving original spec references & filtering excludeUids/godRest
    const uniqueSpecs = [];
    const instKeys = [];
    const seenInst = new Set();
    const loanCounts = new Map();
    for (let i = 0; i < rawList.length; i++) {
      const sp = rawList[i];
      if (!sp || !TABLES.dex[sp.id]) continue;
      if (excludeUidSet.size > 0) {
        const rawUid = sp.uid != null
          ? String(sp.uid)
          : (typeof sp._instanceKey === "string" && sp._instanceKey.startsWith("uid:") ? sp._instanceKey.slice(4) : "");
        if (rawUid && excludeUidSet.has(rawUid)) continue;
      }
      if (excludedGodGroups.size > 0) {
        const gk = ugGodGroupKey(sp);
        if (gk && excludedGodGroups.has(gk)) continue;
      }
      const ik = sp.uid != null
        ? `u:${sp.uid}`
        : (sp._instanceKey != null ? `k:${sp._instanceKey}` : `idx:${i}`);
      if (seenInst.has(ik)) continue;
      seenInst.add(ik);
      if (ugLoan(sp)) {
        // The same pool feeds the optional next wave. Never reserve a fourth
        // distinct copy from one lender, even with merged/rotated offer lists.
        const from = sp.lent?.from || sp.lentFrom || String(sp.uid).split(":")[1];
        if (!from || (loanCounts.get(from) || 0) >= 3) continue;
        loanCounts.set(from, (loanCounts.get(from) || 0) + 1);
      }
      uniqueSpecs.push(sp);
      instKeys.push(ik);
    }

    const emptyReturn = (clampedReason) => ({
      squads: [],
      totalLoot: null,
      summary: {
        squadCount: 0,
        requestedSquadCount,
        clampedReason,
        totalMons: 0,
        avgFloor: 0,
        avgFloorExact: 0,
        minFloor: 0,
        maxFloor: 0,
        totalShardEq: 0,
        totalSph: 0,
        avgDurationMin: 0,
        maxDurationMin: 0,
        fromFloor,
        maxWildDex,
        objective,
        allowDuplicateThemes,
        bayLocked: isBayLocked,
        assignedBays: isBayLocked ? lockedBaysAll.slice() : null,
        selectedThemes: [],
        uniqueThemes: []
      },
      skippedThemes: UG_THEMES.map((theme) => ({
        theme,
        reason: isBayLocked ? "not_queued" : (allowedSet.has(theme) ? "auto_dropped" : "user_excluded"),
        detail: isBayLocked
          ? "当前空闲槽位未分配此主题"
          : (allowedSet.has(theme) ? "可用宝可梦不足，未分配队伍" : "已由用户手动排除")
      })),
      themeEvaluations: UG_THEMES.map((theme) => ({
        theme,
        selected: false,
        excluded: !allowedSet.has(theme),
        estAvgFloor: 0,
        estShardEq: 0,
        estSph: 0
      })),
      baselineComparison: null,
      bench: [],
      nextWavePreview: null,
      allowDuplicateThemes,
      bayLocked: isBayLocked,
      objective
    });

    if (!allowedThemes.length) return emptyReturn("no_allowed_themes");
    if (!uniqueSpecs.length) return emptyReturn("no_candidates");

    const squadSize = uniqueSpecs.length >= 3 ? 3 : uniqueSpecs.length;
    const maxByRoster = uniqueSpecs.length >= 3 ? Math.floor(uniqueSpecs.length / 3) : 1;
    const maxByThemes = isBayLocked ? lockedBaysAll.length : (allowDuplicateThemes ? 4 : allowedThemes.length);
    const K = Math.min(requestedSquadCount, maxByRoster, maxByThemes);
    let clampedReason = null;
    if (K < requestedSquadCount) {
      if (!isBayLocked && !allowDuplicateThemes && maxByThemes < requestedSquadCount && maxByThemes <= maxByRoster) {
        clampedReason = "insufficient_themes";
      } else {
        clampedReason = "insufficient_roster";
      }
    }
    const activeLockedBays = isBayLocked ? lockedBaysAll.slice(0, K) : null;
    const lockedTuple = isBayLocked ? activeLockedBays.map((b) => allowedThemes.indexOf(b.theme)) : null;

    const ugLegalOpts = {
      underground: true,
      elite: false,
      allowMultiMega,
      allowDupSpecies,
      ignoreTeamApart,
      maxLeg: Infinity
    };
    const legalHelper = ugBuildLegalHelper(uniqueSpecs, ugLegalOpts);
    const isLegalIdxArr = legalHelper.isLegalArr;
    const isLegalSpecs = (arr) => {
      const built = [];
      for (let i = 0; i < arr.length; i++) {
        if (!isLegalAddition(built, arr[i], ugLegalOpts)) return false;
        built.push(arr[i]);
      }
      return true;
    };

    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const defaultShinyBonus = opts?.defaultShinyBonus ?? 0.1;
    const ugCfg = settings.UNDERGROUND || UG || {};
    const frCfg = ugCfg.FOE_RANKS || { FROM: 100, EVERY: 50, AFTER: 0.01 };
    ugEnsureCacheConfig(hpBoost, ugCfg.RANK_STAT ?? 1.15, ugCfg.GUARD_MULT ?? 2, frCfg.FROM + (ugCfg.RANK_MAX ?? 5) * frCfg.EVERY, frCfg.AFTER ?? 0.01);

    // Fast pre-filter for huge rosters (> 110 mons, e.g. 568-mon save or 550-mon full-dex):
    // Keep top power mons + top 6 specialists per type so no theme specialist is ever lost.
    let workingIdxList;
    if (uniqueSpecs.length > 110) {
      const quickPower = uniqueSpecs.map((sp, ci) => {
        const lv = Math.min(100, Math.max(1, sp.level || 100));
        const effShinyBonus = resolveShinyBonus(sp, defaultShinyBonus);
        const st = computeStats({
          id: sp.id,
          level: lv,
          rank: sp.rank || 0,
          shiny: Boolean(sp.shiny),
          shinyBonus: effShinyBonus,
          statMult: sp.statMult,
          hpMult: hpBoost,
          taste: sp.taste || null,
          tastePct: sp.tastePct || 0,
          tasteStat: sp.tasteStat || null
        });
        const off = st.atk >= st.spa ? st.atk : st.spa;
        const bulk = Math.sqrt(st.hp * ((st.def + st.spd) * 0.5));
        const pwr = off * 1.15 + bulk * 0.95 + st.spe * 0.35;
        return { ci, pwr, types: TABLES.dex[sp.id].t };
      });
      quickPower.sort((a, b) => b.pwr - a.pwr);
      const keepSet = new Set();
      const topLimit = Math.max(85, K * 24);
      for (let i = 0; i < quickPower.length && keepSet.size < topLimit; i++) {
        keepSet.add(quickPower[i].ci);
      }
      const perTypeCount = {};
      for (let i = 0; i < quickPower.length; i++) {
        const item = quickPower[i];
        for (let ti = 0; ti < item.types.length; ti++) {
          const tp = item.types[ti];
          const cnt = perTypeCount[tp] || 0;
          if (cnt < 6) {
            perTypeCount[tp] = cnt + 1;
            keepSet.add(item.ci);
          }
        }
      }
      workingIdxList = Array.from(keepSet);
    } else {
      workingIdxList = uniqueSpecs.map((_, ci) => ci);
    }

    // Step A: Build mon x theme synergy matrix once with cross-theme unique-foe deduplication & parent-wave cache reuse
    const isPreview = Boolean(opts?._isNextWavePreview);
    const parentCtx = opts?._parentCtx || null;
    const nThemes = allowedThemes.length;
    const refFloor = opts?.refFloor || ugEstimateRefFloor(uniqueSpecs, fromFloor);
    const themeRefs = allowedThemes.map((tk) => ugBuildThemeRefFoes(tk, fromFloor, { maxWildDex, refFloor }));
    const allyTplCache = new Map();

    // Build ally templates & proxy wrappers carrying unique _batchCacheKey without mutating user specs
    const proxySpecs = new Array(uniqueSpecs.length);
    const workingUnits = new Array(uniqueSpecs.length);
    for (let w = 0; w < workingIdxList.length; w++) {
      const ci = workingIdxList[w];
      const sp = uniqueSpecs[ci];
      const tpl = ugGetOrBuildAllyTpl(sp, hpBoost, defaultShinyBonus);
      allyTplCache.set(ci, tpl);
      workingUnits[ci] = tpl;
      proxySpecs[ci] = { ...sp, _batchCacheKey: ci };
    }

    // Deduplicate identical (foeId, isGuard) ref foes across all allowedThemes (~50% reduction across 12 themes!)
    const uniqueFoes = [];
    const uniqueFoeIndex = new Map();
    const themeFoeMap = new Array(nThemes);
    for (let ti = 0; ti < nThemes; ti++) {
      const foes = themeRefs[ti].foes;
      const nGuards = themeRefs[ti].nGuards;
      const mapArr = new Int32Array(foes.length);
      for (let fi = 0; fi < foes.length; fi++) {
        const isG = fi < nGuards ? 1 : 0;
        const fk = foes[fi].u.id * 2 + isG;
        let uIdx = uniqueFoeIndex.get(fk);
        if (uIdx === undefined) {
          uIdx = uniqueFoes.length;
          uniqueFoeIndex.set(fk, uIdx);
          uniqueFoes.push({ u: foes[fi].u, isGuard: isG === 1 });
        }
        mapArr[fi] = uIdx;
      }
      themeFoeMap[ti] = mapArr;
    }

    const canReuseParentMat = Boolean(
      parentCtx &&
      parentCtx.refFloor === refFloor &&
      parentCtx.maxWildDex === maxWildDex &&
      parentCtx.fromFloor === fromFloor &&
      parentCtx.defaultShinyBonus === defaultShinyBonus &&
      parentCtx.bySigTheme
    );
    const parentBySigTheme = canReuseParentMat ? parentCtx.bySigTheme : null;
    const bySigThemeOut = !isPreview && Array.isArray(opts?.previewNextBays) && opts.previewNextBays.length > 0
      ? new Map()
      : null;

    const rawScoreMat = new Array(uniqueSpecs.length);
    const wildScoreMat = new Array(uniqueSpecs.length);
    const vsFoeMat = new Array(uniqueSpecs.length);
    const bestThemeIdx = new Int8Array(uniqueSpecs.length).fill(-1);
    const themeMargin = new Float64Array(uniqueSpecs.length);
    const sigComputedCache = new Map();
    const uFoeBuf = new Float64Array(uniqueFoes.length);

    for (let w = 0; w < workingIdxList.length; w++) {
      const ci = workingIdxList[w];
      const unit = workingUnits[ci];
      const sig = unit._sig;
      const hitSameSig = sigComputedCache.get(sig);
      if (hitSameSig) {
        rawScoreMat[ci] = hitSameSig.scores;
        wildScoreMat[ci] = hitSameSig.wScores;
        vsFoeMat[ci] = hitSameSig.vsArr;
        bestThemeIdx[ci] = hitSameSig.b1Idx;
        themeMargin[ci] = hitSameSig.margin;
        continue;
      }
      const scores = new Float64Array(nThemes);
      const wScores = new Float64Array(nThemes);
      const vsArr = new Array(nThemes);
      let b1 = -1e18, b2 = -1e18, b1Idx = 0;

      // Check if all needed themes are already cached from parent wave (100% exact reuse for nextWavePreview!)
      const pEntry = parentBySigTheme ? parentBySigTheme.get(sig) : null;
      let allHitParent = Boolean(pEntry);
      if (allHitParent) {
        for (let ti = 0; ti < nThemes; ti++) {
          if (!pEntry.has(allowedThemes[ti])) { allHitParent = false; break; }
        }
      }

      if (allHitParent) {
        for (let ti = 0; ti < nThemes; ti++) {
          const rec = pEntry.get(allowedThemes[ti]);
          const sc = rec.sc;
          scores[ti] = sc;
          wScores[ti] = rec.wsc;
          vsArr[ti] = rec.vf;
          if (sc > b1) { b2 = b1; b1 = sc; b1Idx = ti; }
          else if (sc > b2) { b2 = sc; }
        }
      } else {
        for (let u = 0; u < uniqueFoes.length; u++) {
          const uf = uniqueFoes[u];
          uFoeBuf[u] = ugEvalMatchup(unit, uf.u, uf.isGuard);
        }
        let sigMap = bySigThemeOut ? bySigThemeOut.get(sig) : null;
        if (bySigThemeOut && !sigMap) {
          sigMap = new Map();
          bySigThemeOut.set(sig, sigMap);
        }
        for (let ti = 0; ti < nThemes; ti++) {
          const ref = themeRefs[ti];
          const weights = ref.weights;
          const nGuards = ref.nGuards;
          const mapArr = themeFoeMap[ti];
          const nF = mapArr.length;
          const vf = new Float64Array(nF);
          let sc = 0;
          let wsc = 0;
          for (let fi = 0; fi < nF; fi++) {
            const m = uFoeBuf[mapArr[fi]];
            vf[fi] = m;
            const wm = m * weights[fi];
            sc += wm;
            if (fi >= nGuards) wsc += wm;
          }
          scores[ti] = sc;
          wScores[ti] = wsc;
          vsArr[ti] = vf;
          if (sigMap) sigMap.set(allowedThemes[ti], { sc, wsc, vf });
          if (sc > b1) {
            b2 = b1;
            b1 = sc;
            b1Idx = ti;
          } else if (sc > b2) {
            b2 = sc;
          }
        }
      }
      const margin = nThemes > 1 ? (b1 - b2) : 0;
      rawScoreMat[ci] = scores;
      wildScoreMat[ci] = wScores;
      vsFoeMat[ci] = vsArr;
      bestThemeIdx[ci] = b1Idx;
      themeMargin[ci] = margin;
      sigComputedCache.set(sig, { scores, wScores, vsArr, b1Idx, margin });
    }

    // Build per-theme sorted candidate rankings + diverse activePool for joint optimization
    const perThemeRanked = new Array(nThemes);
    const perThemeWildRanked = new Array(nThemes);
    const activePoolSet = new Set();
    const perThemeTake = Math.max(10, K * 3 + 4);
    const shortlistKeyOf = (sp) => {
      if (isMegaId(sp.id)) return `mega:${sp.id}:${sp.shiny ? 1 : 0}`;
      const sf = singleFormOf(sp.id);
      return sf !== null ? `sf:${sf}` : `${sp.shiny ? "s" : "n"}:${sp.id}`;
    };

    for (let ti = 0; ti < nThemes; ti++) {
      const ranked = workingIdxList.slice().sort((a, b) => rawScoreMat[b][ti] - rawScoreMat[a][ti]);
      const wildRanked = workingIdxList.slice().sort((a, b) => wildScoreMat[b][ti] - wildScoreMat[a][ti]);
      perThemeRanked[ti] = ranked;
      perThemeWildRanked[ti] = wildRanked;
      const spCounts = new Map();
      let added = 0;
      for (let r = 0; r < ranked.length && added < perThemeTake; r++) {
        const ci = ranked[r];
        const sk = shortlistKeyOf(uniqueSpecs[ci]);
        // Across K squads, up to K distinct individuals of the same beingKey (or single-form family) may serve different bays
        const cap = allowDupSpecies ? Math.max(3, K) : Math.min(4, Math.max(1, K));
        const cnt = spCounts.get(sk) || 0;
        if (cnt >= cap) continue;
        spCounts.set(sk, cnt + 1);
        activePoolSet.add(ci);
        added++;
      }
      // Include top-2 guard-counter specialists across ALL guards (never truncating at 6!)
      const nGuards = themeRefs[ti].nGuards || 0;
      for (let gi = 0; gi < nGuards; gi++) {
        let b1 = -1, b2 = -1, s1 = -1e18, s2 = -1e18;
        for (let w = 0; w < workingIdxList.length; w++) {
          const ci = workingIdxList[w];
          const sc = vsFoeMat[ci][ti][gi];
          if (sc > s1) {
            s2 = s1; b2 = b1;
            s1 = sc; b1 = ci;
          } else if (sc > s2) {
            s2 = sc; b2 = ci;
          }
        }
        if (b1 !== -1) activePoolSet.add(b1);
        if (b2 !== -1) activePoolSet.add(b2);
      }
      // Also include top-5 wild-attrition specialists per theme
      for (let r = 0; r < Math.min(5, wildRanked.length); r++) {
        activePoolSet.add(wildRanked[r]);
      }
    }
    // Backfill activePool up to at least K*3 + 12 if needed
    const minPoolTarget = Math.min(workingIdxList.length, K * squadSize + 12);
    if (activePoolSet.size < minPoolTarget) {
      const overallRanked = workingIdxList.slice().sort((a, b) => {
        let sa = 0, sb = 0;
        for (let ti = 0; ti < nThemes; ti++) {
          sa += rawScoreMat[a][ti];
          sb += rawScoreMat[b][ti];
        }
        return sb - sa;
      });
      for (let r = 0; r < overallRanked.length && activePoolSet.size < minPoolTarget; r++) {
        activePoolSet.add(overallRanked[r]);
      }
    }
    const activePool = Array.from(activePoolSet);

    // Common Random Numbers (CRN) per-theme deterministic seeds + memoized sim evaluator (shared across waves!)
    const userSeed = opts?.seed !== undefined ? (opts.seed >>> 0) : 0;
    const themeSeed = (themeKey, phaseSalt) => {
      let h = (2166136261 ^ userSeed ^ (phaseSalt * 2654435761)) >>> 0;
      for (let i = 0; i < themeKey.length; i++) {
        h ^= themeKey.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      h ^= fromFloor * 131;
      return h >>> 0;
    };

    const simCommonBase = {
      fromFloor,
      maxWildDex,
      megaUnlocked,
      kalosDone,
      remainingMegaStones,
      stoneDry,
      arceusUnlocked,
      remainingPlates,
      isNight: false,
      defaultShinyBonus: opts?.defaultShinyBonus,
      _allyTplCache: allyTplCache
    };

    const simCache = (parentCtx && parentCtx.simCache && parentCtx.fromFloor === fromFloor && parentCtx.maxWildDex === maxWildDex && parentCtx.userSeed === userSeed && parentCtx.defaultShinyBonus === defaultShinyBonus)
      ? parentCtx.simCache
      : new Map();
    const memberSimSig = (ci) => {
      const base = workingUnits[ci]?._sig || instKeys[ci];
      const sp = uniqueSpecs[ci];
      if (ugLoan(sp)) {
        const lb = Number(sp.lootBonus ?? sp.friendBonus) || 0;
        return `${base}#L${lb}`;
      }
      return base;
    };
    const squadSigKey = (memberIndices) => {
      const len = memberIndices.length;
      if (len === 3) {
        const s0 = memberSimSig(memberIndices[0]);
        const s1 = memberSimSig(memberIndices[1]);
        const s2 = memberSimSig(memberIndices[2]);
        if (s0 <= s1) {
          if (s1 <= s2) return `${s0};${s1};${s2}`;
          return s0 <= s2 ? `${s0};${s2};${s1}` : `${s2};${s0};${s1}`;
        }
        if (s0 <= s2) return `${s1};${s0};${s2}`;
        return s1 <= s2 ? `${s1};${s2};${s0}` : `${s2};${s1};${s0}`;
      }
      return memberIndices.map((ci) => memberSimSig(ci)).sort().join(";");
    };
    const evalSquadSim = (themeKey, memberIndices, nRuns, phaseSalt) => {
      const ck = `${phaseSalt}|${nRuns}|${themeKey}|${squadSigKey(memberIndices)}`;
      let res = simCache.get(ck);
      if (!res) {
        const sqProxies = memberIndices.map((ci) => proxySpecs[ci]);
        res = simulateUndergroundSquad(themeKey, sqProxies, nRuns, {
          ...simCommonBase,
          seed: themeSeed(themeKey, phaseSalt)
        });
        simCache.set(ck, res);
      }
      return res;
    };

    // Build top-coverage legal squad for theme ti using diverse shortlist (overall + ALL guard specialists + wild-endurance)
    const pickTopLegalSquadForTheme = (ti, excludeSet) => {
      const ranked = perThemeRanked[ti];
      const wildRanked = perThemeWildRanked[ti];
      const nGuards = themeRefs[ti].nGuards || 0;
      const exclGod = excludeSet && excludeSet.size ? new Set() : null;
      if (exclGod) {
        for (const eci of excludeSet) {
          const gk = ugGodGroupKey(uniqueSpecs[eci]);
          if (gk) exclGod.add(gk);
        }
      }
      const isExcl = (ci) => {
        if (excludeSet && excludeSet.has(ci)) return true;
        if (exclGod && exclGod.size) {
          const gk = ugGodGroupKey(uniqueSpecs[ci]);
          if (gk && exclGod.has(gk)) return true;
        }
        return false;
      };
      const topPool = [];
      const topSet = new Set();
      const topSpCnt = new Map();
      const spCap = allowDupSpecies ? 2 : 1;
      const pushCand = (ci) => {
        if (topSet.has(ci) || isExcl(ci)) return false;
        const sk = shortlistKeyOf(uniqueSpecs[ci]);
        const cnt = topSpCnt.get(sk) || 0;
        if (cnt >= spCap) return false;
        topSpCnt.set(sk, cnt + 1);
        topSet.add(ci);
        topPool.push(ci);
        return true;
      };
      for (let r = 0; r < ranked.length && topPool.length < 7; r++) {
        pushCand(ranked[r]);
      }
      for (let r = 0; r < wildRanked.length && topPool.length < 11; r++) {
        pushCand(wildRanked[r]);
      }
      const nWilds = Math.max(1, themeRefs[ti].foes.length - nGuards);
      for (let gi = 0; gi < nGuards && topPool.length < 15; gi++) {
        let bestCi = -1;
        let bestV = -1e18;
        for (let r = 0; r < ranked.length; r++) {
          const ci = ranked[r];
          if (topSet.has(ci) || isExcl(ci)) continue;
          const v = vsFoeMat[ci][ti][gi] + (wildScoreMat[ci][ti] / nWilds) * 0.25;
          if (v > bestV) {
            bestV = v;
            bestCi = ci;
          }
        }
        if (bestCi !== -1) pushCand(bestCi);
      }
      if (topPool.length <= squadSize) {
        const built = [];
        for (let i = 0; i < topPool.length; i++) {
          if (legalHelper.canAddIdx(built, topPool[i])) {
            built.push(topPool[i]);
          }
        }
        return built;
      }
      let bestCombo = null;
      let bestCov = -1e18;
      const tmpC = [0, 0, 0];
      for (let i = 0; i < topPool.length; i++) {
        const a = topPool[i];
        tmpC[0] = a;
        for (let j = i + 1; j < topPool.length; j++) {
          const b = topPool[j];
          if (!legalHelper.pairOk(a, b)) continue;
          tmpC[1] = b;
          for (let k = j + 1; k < topPool.length; k++) {
            const c = topPool[k];
            if (!legalHelper.pairOk(a, c) || !legalHelper.pairOk(b, c)) continue;
            tmpC[2] = c;
            const cov = ugCoverageScore(tmpC, ti, vsFoeMat, themeRefs);
            if (cov > bestCov) {
              bestCov = cov;
              bestCombo = [a, b, c];
            }
          }
        }
      }
      if (bestCombo) return bestCombo;
      const fallback = [];
      for (let i = 0; i < ranked.length && fallback.length < squadSize; i++) {
        const ci = ranked[i];
        if (isExcl(ci)) continue;
        if (legalHelper.canAddIdx(fallback, ci)) {
          fallback.push(ci);
        }
      }
      return fallback;
    };

    // Stage 1: Real-sim profile every allowed theme with full CRN search accuracy
    const probeSquad0 = pickTopLegalSquadForTheme(0, null);
    const probeRuns0 = opts?.searchRuns ? Math.max(2, Math.min(12, Math.floor(Number(opts.searchRuns)))) : 4;
    const probeSim0 = evalSquadSim(allowedThemes[0], probeSquad0, probeRuns0, 1);
    const estFloorsDepth = Math.max(1, probeSim0.avgFloor - (fromFloor - 1));
    const searchRuns = opts?.searchRuns
      ? probeRuns0
      : (estFloorsDepth > 140 ? 4 : (estFloorsDepth > 60 ? 5 : 8));

    const themeProfiles = new Array(nThemes);
    for (let ti = 0; ti < nThemes; ti++) {
      const sq = ti === 0 ? probeSquad0 : pickTopLegalSquadForTheme(ti, null);
      const sim = (ti === 0 && searchRuns === probeRuns0) ? probeSim0 : evalSquadSim(allowedThemes[ti], sq, searchRuns, 1);
      const cov = ugCoverageScore(sq, ti, vsFoeMat, themeRefs);
      themeProfiles[ti] = {
        theme: allowedThemes[ti],
        themeIdx: ti,
        topSquad: sq,
        sim,
        cov
      };
    }

    // Build fixed reference scale for balanced objective (invariant across all comparisons in this call)
    const meanFloorGain = themeProfiles.reduce((a, p) => a + Math.max(1, p.sim.avgFloor - (fromFloor - 1)), 0) / nThemes;
    const meanShardEq = themeProfiles.reduce((a, p) => a + Math.max(1, p.sim.shardEq), 0) / nThemes;
    const meanSph = themeProfiles.reduce((a, p) => a + Math.max(1, p.sim.sph), 0) / nThemes;
    const refScale = {
      floorGain: Math.max(5, meanFloorGain),
      shardEq: Math.max(50, meanShardEq * K),
      sph: Math.max(100, meanSph * K)
    };

    const singleSimObjVal = (sim) => {
      if (!sim || !sim.valid) return -1e9;
      const risk = sim.riskScore ?? sim.avgFloor;
      if (objective === "loot") return sim.shardEq + risk * 0.5 + sim.sph * 0.001;
      if (objective === "floor") return sim.avgFloor * 1000 + risk * 10 + sim.shardEq * 0.01 + sim.sph * 0.001;
      if (objective === "sph") return sim.sph + sim.shardEq * 0.05 + risk * 0.5;
      const nShard = sim.shardEq / Math.max(1, refScale.shardEq / K);
      const nFloor = Math.max(0, sim.avgFloor - (fromFloor - 1)) / refScale.floorGain;
      const nSph = sim.sph / Math.max(1, refScale.sph / K);
      return 0.45 * nShard + 0.35 * nFloor + 0.20 * nSph + risk * 1e-4;
    };

    const batchMetric = (sims) => {
      const k = sims.length;
      if (!k) return -1e18;
      let sumShard = 0, sumFloor = 0, sumSph = 0, sumRisk = 0;
      for (let i = 0; i < k; i++) {
        const s = sims[i];
        sumShard += s.shardEq || 0;
        sumFloor += s.avgFloor || 0;
        sumSph += s.sph || 0;
        sumRisk += (s.riskScore ?? s.avgFloor) || 0;
      }
      const avgF = sumFloor / k;
      const avgRisk = sumRisk / k;
      if (objective === "loot") return sumShard + avgRisk * 0.5 + sumSph * 0.001;
      if (objective === "floor") return avgF * 1000 + avgRisk * 10 + sumShard * 0.01 + sumSph * 0.001;
      if (objective === "sph") return sumSph + sumShard * 0.05 + avgRisk * 0.5;
      const nShard = sumShard / refScale.shardEq;
      const nFloor = Math.max(0, avgF - (fromFloor - 1)) / refScale.floorGain;
      const nSph = sumSph / refScale.sph;
      return 0.45 * nShard + 0.35 * nFloor + 0.20 * nSph + avgRisk * 1e-4;
    };

    // Calibrated per-theme real-sim objective weight for ranking theme tuples before real-sim evaluation
    const themeObjWeight = themeProfiles.map((p) => {
      const v = singleSimObjVal(p.sim);
      return Number.isFinite(v) ? v : 0;
    });
    const themeOrderByObj = themeProfiles
      .map((p) => p.themeIdx)
      .sort((a, b) => themeObjWeight[b] - themeObjWeight[a]);

    // Step B: Generate candidate theme combinations / multisets of size K (or lock strictly to assignedBays!)
    const themeTuples = [];
    const seenTuples = new Set();
    const pushTuple = (arr) => {
      if (arr.length !== K) return;
      const sorted = arr.slice().sort((a, b) => a - b);
      const key = sorted.join(",");
      if (!seenTuples.has(key)) {
        seenTuples.add(key);
        themeTuples.push(sorted);
      }
    };

    if (isBayLocked) {
      // Exact bay-order theme tuple (never re-sorted so squad[q] stays bound to activeLockedBays[q])
      themeTuples.push(lockedTuple.slice());
    } else if (!allowDuplicateThemes) {
      // Exact enumeration over top <=8 ranked themes: at most C(8,4)=70 combinations (vs C(12,4)=495)
      const combPool = nThemes > 8 ? themeOrderByObj.slice(0, 8) : null;
      const poolLen = combPool ? combPool.length : nThemes;
      const comb = [];
      const dfs = (start) => {
        if (comb.length === K) {
          pushTuple(comb);
          return;
        }
        for (let i = start; i <= poolLen - (K - comb.length); i++) {
          comb.push(combPool ? combPool[i] : i);
          dfs(i + 1);
          comb.pop();
        }
      };
      dfs(0);
    } else {
      // Pure single-theme multisets for top themes
      for (let i = 0; i < Math.min(nThemes, 6); i++) {
        pushTuple(new Array(K).fill(themeOrderByObj[i]));
      }
      // Top-2 & Top-3 mixed splits
      const t0 = themeOrderByObj[0];
      const t1 = themeOrderByObj[Math.min(1, nThemes - 1)];
      const t2 = themeOrderByObj[Math.min(2, nThemes - 1)];
      const t3 = themeOrderByObj[Math.min(3, nThemes - 1)];
      if (K >= 2 && nThemes >= 2) {
        for (let c0 = 1; c0 < K; c0++) {
          const arr = [];
          for (let j = 0; j < c0; j++) arr.push(t0);
          for (let j = c0; j < K; j++) arr.push(t1);
          pushTuple(arr);
        }
      }
      if (K >= 3 && nThemes >= 3) {
        const arr3 = [t0, t0, t1, t2].slice(0, K);
        pushTuple(arr3);
        if (K === 4) {
          pushTuple([t0, t1, t1, t2]);
          pushTuple([t0, t0, t2, t2]);
          pushTuple([t0, t1, t2, t3]);
        }
      }
      // Also include top distinct combinations if nThemes >= K
      if (nThemes >= K) {
        pushTuple(themeOrderByObj.slice(0, K));
        if (nThemes > K) {
          for (let drop = K - 1; drop >= 0; drop--) {
            const alt = themeOrderByObj.slice(0, K);
            alt[drop] = themeOrderByObj[K];
            pushTuple(alt);
          }
        }
      }
    }

    // Step C: Build globally-optimal initial disjoint allocation for EVERY candidate theme tuple
    const tupleCandidates = [];
    for (let t = 0; t < themeTuples.length; t++) {
      const tuple = themeTuples[t];
      const initSquads = ugSolveMinCostAssignment(tuple, squadSize, activePool, rawScoreMat, uniqueSpecs, ugLegalOpts, legalHelper);
      const { squads: refinedSquads, covs } = ugRefineAnalytical(
        initSquads, tuple, activePool, vsFoeMat, themeRefs, uniqueSpecs, ugLegalOpts, legalHelper
      );
      // Proxy score combines real-sim per-theme objective weight with normalized coverage delta relative to solo ceiling
      let proxyScore = 0;
      for (let q = 0; q < K; q++) {
        const ti = tuple[q];
        const baseCov = themeProfiles[ti].cov;
        const normCovDelta = (covs[q] - baseCov) / Math.max(1, themeRefs[ti].weightSum);
        const weight = themeObjWeight[ti];
        const scale = Math.max(1, Math.abs(weight));
        proxyScore += weight + normCovDelta * scale * 0.9;
      }
      tupleCandidates.push({ tuple, squads: refinedSquads, proxyScore });

      // When tuple has duplicate themes, also test a tiered-stacking partition (top-3 together, next-3 together...)
      // because Underground loot is super-linear in floors cleared!
      const hasDupInTuple = new Set(tuple).size < tuple.length;
      if (hasDupInTuple) {
        const usedTier = new Set();
        const tieredSquads = [];
        for (let q = 0; q < K; q++) {
          const sq = pickTopLegalSquadForTheme(tuple[q], usedTier);
          for (let m = 0; m < sq.length; m++) usedTier.add(sq[m]);
          tieredSquads.push(sq);
        }
        if (tieredSquads.every((sq) => sq.length === squadSize)) {
          tupleCandidates.push({ tuple, squads: tieredSquads, proxyScore: proxyScore - 1e-6 });
        }
      }
    }

    // Build Naive Sequential Greedy baseline (in bay order when bayLocked, else canonical allowedThemes order)
    const baselineThemesIdx = [];
    for (let q = 0; q < K; q++) {
      baselineThemesIdx.push(isBayLocked ? lockedTuple[q] : (allowDuplicateThemes ? (q % nThemes) : q));
    }
    const baselineUsed = new Set();
    const baselineSquads = [];
    for (let q = 0; q < K; q++) {
      const ti = baselineThemesIdx[q];
      const sq = pickTopLegalSquadForTheme(ti, baselineUsed);
      for (let m = 0; m < sq.length; m++) baselineUsed.add(sq[m]);
      baselineSquads.push(sq);
    }

    tupleCandidates.sort((a, b) => b.proxyScore - a.proxyScore);

    // Select top distinct theme tuples to evaluate with real simulateUndergroundSquad
    const maxEvalTuples = estFloorsDepth > 140 ? 3 : (estFloorsDepth > 60 ? 5 : 6);
    const evalPool = [];
    const evalKeys = new Set();
    const allocKeyOf = (tuple, squads) =>
      tuple.map((ti, q) => `${ti}:${squads[q].slice().sort((a, b) => a - b).join(".")}`).join("|");
    const addEvalCandidate = (cand) => {
      const key = allocKeyOf(cand.tuple, cand.squads);
      if (evalKeys.has(key)) return;
      evalKeys.add(key);
      evalPool.push({ ...cand, allocKey: key });
    };
    for (let i = 0; i < tupleCandidates.length && evalPool.length < maxEvalTuples; i++) {
      addEvalCandidate(tupleCandidates[i]);
    }
    if (!isBayLocked) {
      // Always ensure top-K-by-Stage-1-real-sim tuple & best distinct tuple (when allowDuplicateThemes) enter the tournament
      const topObjTuple = allowDuplicateThemes
        ? new Array(K).fill(themeOrderByObj[0])
        : themeOrderByObj.slice(0, K).sort((a, b) => a - b);
      const topObjCand = tupleCandidates.find((c) => c.tuple.join(",") === topObjTuple.join(","));
      if (topObjCand) addEvalCandidate(topObjCand);
      if (allowDuplicateThemes && nThemes >= K) {
        const topDistinctKey = themeOrderByObj.slice(0, K).sort((a, b) => a - b).join(",");
        const topDistinctCand = tupleCandidates.find((c) => c.tuple.join(",") === topDistinctKey);
        if (topDistinctCand) addEvalCandidate(topDistinctCand);
      }
    }
    // When K === 1 (e.g. single idle bay), seed evalPool with top diverse legal 3-mon combos (matching optimizeUndergroundSquad quality!)
    let topFinalistsK1 = null;
    if (K === 1 && squadSize === 3 && evalPool.length >= 1) {
      const ti0 = evalPool[0].tuple[0];
      const ranked0 = perThemeRanked[ti0];
      const wild0 = perThemeWildRanked[ti0];
      const nGuards0 = themeRefs[ti0].nGuards || 0;
      const nWilds0 = Math.max(1, themeRefs[ti0].foes.length - nGuards0);
      const topPool0 = [];
      const topSet0 = new Set();
      const topSpCnt0 = new Map();
      const spCap0 = allowDupSpecies ? 2 : 1;
      const push0 = (ci) => {
        if (topSet0.has(ci)) return false;
        const sk = shortlistKeyOf(uniqueSpecs[ci]);
        const cnt = topSpCnt0.get(sk) || 0;
        if (cnt >= spCap0) return false;
        topSpCnt0.set(sk, cnt + 1);
        topSet0.add(ci);
        topPool0.push(ci);
        return true;
      };
      for (let r = 0; r < ranked0.length && topPool0.length < 8; r++) push0(ranked0[r]);
      for (let r = 0; r < wild0.length && topPool0.length < 13; r++) push0(wild0[r]);
      const guardOrd0 = Array.from({ length: nGuards0 }, (_, gi) => {
        let curBest = -1e18;
        for (let pi = 0; pi < topPool0.length; pi++) {
          if (vsFoeMat[topPool0[pi]][ti0][gi] > curBest) curBest = vsFoeMat[topPool0[pi]][ti0][gi];
        }
        return { gi, curBest };
      }).sort((a, b) => a.curBest - b.curBest);
      for (let gIdx = 0; gIdx < guardOrd0.length && topPool0.length < 18; gIdx++) {
        const { gi, curBest } = guardOrd0[gIdx];
        const want = curBest < 0.5 ? 2 : 1;
        for (let pick = 0; pick < want && topPool0.length < 18; pick++) {
          let bCi = -1, bV = -1e18;
          for (let r = 0; r < ranked0.length; r++) {
            const ci = ranked0[r];
            if (topSet0.has(ci)) continue;
            const sk = shortlistKeyOf(uniqueSpecs[ci]);
            if ((topSpCnt0.get(sk) || 0) >= spCap0) continue;
            const v = vsFoeMat[ci][ti0][gi] + (wildScoreMat[ci][ti0] / nWilds0) * 0.45;
            if (v > bV) { bV = v; bCi = ci; }
          }
          if (bCi !== -1) push0(bCi);
          else break;
        }
      }
      const combos1 = [];
      const tmpC = [0, 0, 0];
      for (let i = 0; i < topPool0.length; i++) {
        const a = topPool0[i];
        tmpC[0] = a;
        for (let j = i + 1; j < topPool0.length; j++) {
          const b = topPool0[j];
          if (!legalHelper.pairOk(a, b)) continue;
          tmpC[1] = b;
          for (let k = j + 1; k < topPool0.length; k++) {
            const c = topPool0[k];
            if (!legalHelper.pairOk(a, c) || !legalHelper.pairOk(b, c)) continue;
            tmpC[2] = c;
            combos1.push({ c: [a, b, c], cov: ugCoverageScore(tmpC, ti0, vsFoeMat, themeRefs) });
          }
        }
      }
      combos1.sort((a, b) => b.cov - a.cov);
      for (let idx = 0; idx < Math.min(14, combos1.length); idx++) {
        addEvalCandidate({ tuple: [ti0], squads: [combos1[idx].c], proxyScore: evalPool[0].proxyScore - idx * 1e-6 });
      }
      topFinalistsK1 = [];
    }
    // When few theme tuples exist (including bay-locked mode or allowedThemes.length === K), add diverse coordinated seeds
    // while strictly preserving squad[q] -> baseTuple[q] alignment!
    if (evalPool.length < 3 && K >= 2 && evalPool.length >= 1) {
      const baseTuple = evalPool[0].tuple;
      const buildOrderSeed = (slotOrder) => {
        const usedSeed = new Set();
        const altSquads = new Array(K);
        for (let s = 0; s < K; s++) {
          const q = slotOrder[s];
          const sq = pickTopLegalSquadForTheme(baseTuple[q], usedSeed);
          for (let m = 0; m < sq.length; m++) usedSeed.add(sq[m]);
          altSquads[q] = sq;
        }
        if (altSquads.every((sq) => sq && sq.length === squadSize)) {
          const { squads: refinedAlt } = ugRefineAnalytical(
            altSquads, baseTuple, activePool, vsFoeMat, themeRefs, uniqueSpecs, ugLegalOpts, legalHelper
          );
          addEvalCandidate({ tuple: baseTuple.slice(), squads: refinedAlt, proxyScore: evalPool[0].proxyScore - 1e-6 });
        }
      };
      const slotIndices = Array.from({ length: K }, (_, q) => q);
      // Seed A: highest real-sim theme objective first
      buildOrderSeed(slotIndices.slice().sort((a, b) => themeObjWeight[baseTuple[b]] - themeObjWeight[baseTuple[a]]));
      // Seed B: highest specialist scarcity first
      const themeScarcity = (ti) => {
        const rk = perThemeRanked[ti];
        if (!rk || rk.length < 2) return 0;
        const top = rawScoreMat[rk[0]][ti];
        const ref = rawScoreMat[rk[Math.min(4, rk.length - 1)]][ti];
        return top - ref;
      };
      buildOrderSeed(slotIndices.slice().sort((a, b) => themeScarcity(baseTuple[b]) - themeScarcity(baseTuple[a])));
      if (isBayLocked) {
        // Seed C: reverse bay order
        buildOrderSeed(slotIndices.slice().reverse());
      }
    }

    let bestState = null;
    let runnerUpState = null;
    for (let i = 0; i < evalPool.length; i++) {
      const cand = evalPool[i];
      const sims = cand.squads.map((sq, q) => evalSquadSim(allowedThemes[cand.tuple[q]], sq, searchRuns, 1));
      const metric = batchMetric(sims);
      const stateObj = {
        allocKey: cand.allocKey,
        tuple: cand.tuple.slice(),
        squads: cand.squads.map((sq) => sq.slice()),
        sims,
        metric
      };
      if (topFinalistsK1) topFinalistsK1.push(stateObj);
      if (!bestState || metric > bestState.metric) {
        if (bestState && bestState.allocKey !== stateObj.allocKey) {
          runnerUpState = bestState;
        }
        bestState = stateObj;
      } else if (
        bestState.allocKey !== stateObj.allocKey &&
        (!runnerUpState || metric > runnerUpState.metric)
      ) {
        runnerUpState = stateObj;
      }
    }

    // Snapshot pre-local-search best coordinated state so Step E's held-out finalRuns validation
    // protects against low-run Monte Carlo overfitting during Step D hill-climbing.
    const preLocalSearchState = bestState
      ? {
          allocKey: bestState.allocKey,
          tuple: bestState.tuple.slice(),
          squads: bestState.squads.map((sq) => sq.slice())
        }
      : null;

    // Step D: Joint Cross-Squad Local Search Refinement with safe convergence early stopping
    const maxRounds = estFloorsDepth > 140 ? 1 : 2;
    const maxThemeSwaps = estFloorsDepth > 140 ? 2 : 4;
    const maxCrossMoves = estFloorsDepth > 140 ? 4 : (estFloorsDepth > 60 ? 8 : 12);
    const maxBenchMovesPerSquad = estFloorsDepth > 140 ? 2 : (estFloorsDepth > 60 ? 2 : 3);

    for (let round = 0; round < maxRounds; round++) {
      let roundImproved = false;

      // D1: Whole-squad swap between two themes (in bayLocked mode, swaps squads while keeping bay->theme fixed!)
      if (K >= 2) {
        const themeSwapCands = [];
        for (let q1 = 0; q1 < K; q1++) {
          for (let q2 = q1 + 1; q2 < K; q2++) {
            const t1 = bestState.tuple[q1];
            const t2 = bestState.tuple[q2];
            if (t1 === t2) continue;
            const curCov = ugCoverageScore(bestState.squads[q1], t1, vsFoeMat, themeRefs)
              + ugCoverageScore(bestState.squads[q2], t2, vsFoeMat, themeRefs);
            const swapCov = ugCoverageScore(bestState.squads[q1], t2, vsFoeMat, themeRefs)
              + ugCoverageScore(bestState.squads[q2], t1, vsFoeMat, themeRefs);
            themeSwapCands.push({ q1, q2, deltaCov: swapCov - curCov });
          }
        }
        themeSwapCands.sort((a, b) => b.deltaCov - a.deltaCov);
        const minThemeDelta = estFloorsDepth > 130 ? -2.5 : -6.0;
        let testedSwaps = 0;
        for (let m = 0; m < themeSwapCands.length && testedSwaps < maxThemeSwaps; m++) {
          const mv = themeSwapCands[m];
          if (mv.deltaCov < minThemeDelta && testedSwaps > 0) break;
          testedSwaps++;
          const t1 = bestState.tuple[mv.q1];
          const t2 = bestState.tuple[mv.q2];
          if (t1 === t2) continue;
          const s1New = evalSquadSim(allowedThemes[t1], bestState.squads[mv.q2], searchRuns, 1);
          const s2New = evalSquadSim(allowedThemes[t2], bestState.squads[mv.q1], searchRuns, 1);
          const trialSims = bestState.sims.slice();
          trialSims[mv.q1] = s1New;
          trialSims[mv.q2] = s2New;
          const trialMetric = batchMetric(trialSims);
          if (trialMetric > bestState.metric + 1e-9) {
            const tmpSq = bestState.squads[mv.q1];
            bestState.squads[mv.q1] = bestState.squads[mv.q2];
            bestState.squads[mv.q2] = tmpSq;
            bestState.sims = trialSims;
            bestState.metric = trialMetric;
            roundImproved = true;
          }
        }
      }

      // D2: Cross-squad 1-for-1 member swaps (Squad A[i] <-> Squad B[j]) with safe early stop
      if (K >= 2) {
        const crossCandidates = [];
        for (let q1 = 0; q1 < K; q1++) {
          for (let q2 = q1 + 1; q2 < K; q2++) {
            const s1 = bestState.squads[q1];
            const s2 = bestState.squads[q2];
            const t1 = bestState.tuple[q1];
            const t2 = bestState.tuple[q2];
            const baseCov = ugCoverageScore(s1, t1, vsFoeMat, themeRefs) + ugCoverageScore(s2, t2, vsFoeMat, themeRefs);
            const n1 = s1.slice();
            const n2 = s2.slice();
            for (let i = 0; i < s1.length; i++) {
              const orig1 = s1[i];
              for (let j = 0; j < s2.length; j++) {
                const orig2 = s2[j];
                n1[i] = orig2;
                n2[j] = orig1;
                if (isLegalIdxArr(n1) && isLegalIdxArr(n2)) {
                  const newCov = ugCoverageScore(n1, t1, vsFoeMat, themeRefs) + ugCoverageScore(n2, t2, vsFoeMat, themeRefs);
                  crossCandidates.push({ q1, q2, i, j, deltaCov: newCov - baseCov });
                }
                n1[i] = orig1;
                n2[j] = orig2;
              }
            }
          }
        }
        crossCandidates.sort((a, b) => b.deltaCov - a.deltaCov);
        const toTest = crossCandidates.slice(0, maxCrossMoves);
        let noGainStreak = 0;
        const maxNoGain = round > 0 ? 3 : 4;
        for (let m = 0; m < toTest.length; m++) {
          const mv = toTest[m];
          if (noGainStreak >= maxNoGain && mv.deltaCov < 0) break;
          const n1 = bestState.squads[mv.q1].slice();
          const n2 = bestState.squads[mv.q2].slice();
          const tmp = n1[mv.i];
          n1[mv.i] = n2[mv.j];
          n2[mv.j] = tmp;
          if (!isLegalIdxArr(n1) || !isLegalIdxArr(n2)) continue;
          const sim1 = evalSquadSim(allowedThemes[bestState.tuple[mv.q1]], n1, searchRuns, 1);
          const sim2 = evalSquadSim(allowedThemes[bestState.tuple[mv.q2]], n2, searchRuns, 1);
          const trialSims = bestState.sims.slice();
          trialSims[mv.q1] = sim1;
          trialSims[mv.q2] = sim2;
          const trialMetric = batchMetric(trialSims);
          if (trialMetric > bestState.metric + 1e-9) {
            bestState.squads[mv.q1] = n1;
            bestState.squads[mv.q2] = n2;
            bestState.sims = trialSims;
            bestState.metric = trialMetric;
            roundImproved = true;
            noGainStreak = 0;
          } else {
            noGainStreak++;
          }
        }
      }

      // D3: Bench-to-squad replacements (Squad A[i] <-> unused bench candidate, honoring v0.6.40 godRest)
      const assignedNow = new Set();
      const assignedGod = new Set();
      for (let q = 0; q < K; q++) {
        for (let i = 0; i < bestState.squads[q].length; i++) {
          const ci = bestState.squads[q][i];
          assignedNow.add(ci);
          const gk = ugGodGroupKey(uniqueSpecs[ci]);
          if (gk) assignedGod.add(gk);
        }
      }
      const benchPool = activePool.filter((ci) => !assignedNow.has(ci));
      if (benchPool.length) {
        for (let q = 0; q < K; q++) {
          const sq = bestState.squads[q];
          const ti = bestState.tuple[q];
          const baseCov = ugCoverageScore(sq, ti, vsFoeMat, themeRefs);
          const benchMoves = [];
          const nSq = sq.slice();
          for (let i = 0; i < sq.length; i++) {
            const orig = sq[i];
            const origGk = ugGodGroupKey(uniqueSpecs[orig]);
            for (let b = 0; b < benchPool.length; b++) {
              const candCi = benchPool[b];
              if (assignedNow.has(candCi)) continue;
              const candGk = ugGodGroupKey(uniqueSpecs[candCi]);
              if (candGk && candGk !== origGk && assignedGod.has(candGk)) continue;
              nSq[i] = candCi;
              if (isLegalIdxArr(nSq)) {
                const newCov = ugCoverageScore(nSq, ti, vsFoeMat, themeRefs);
                benchMoves.push({ i, candCi, deltaCov: newCov - baseCov });
              }
            }
            nSq[i] = orig;
          }
          benchMoves.sort((a, b) => b.deltaCov - a.deltaCov);
          const testBench = benchMoves.slice(0, maxBenchMovesPerSquad);
          for (let m = 0; m < testBench.length; m++) {
            const mv = testBench[m];
            if (assignedNow.has(mv.candCi)) continue;
            const origCi = bestState.squads[q][mv.i];
            const origGk = ugGodGroupKey(uniqueSpecs[origCi]);
            const candGk = ugGodGroupKey(uniqueSpecs[mv.candCi]);
            if (candGk && candGk !== origGk && assignedGod.has(candGk)) continue;
            const trialSq = bestState.squads[q].slice();
            trialSq[mv.i] = mv.candCi;
            if (!isLegalIdxArr(trialSq)) continue;
            const newSim = evalSquadSim(allowedThemes[ti], trialSq, searchRuns, 1);
            const trialSims = bestState.sims.slice();
            trialSims[q] = newSim;
            const trialMetric = batchMetric(trialSims);
            if (trialMetric > bestState.metric + 1e-9) {
              bestState.squads[q] = trialSq;
              bestState.sims = trialSims;
              bestState.metric = trialMetric;
              assignedNow.delete(origCi);
              assignedNow.add(mv.candCi);
              if (origGk) assignedGod.delete(origGk);
              if (candGk) assignedGod.add(candGk);
              roundImproved = true;
            }
          }
        }
      }

      if (!roundImproved) break;
    }

    // Step E: Final deterministic evaluation (higher runs) for winning squads, runner-up, & naive sequential baseline
    const evalFinalState = (tuple, squads) => squads.map((sq, q) => {
      const ti = tuple[q];
      const theme = allowedThemes[ti];
      const sim = evalSquadSim(theme, sq, finalRuns, 2);
      return { q, ti, theme, memberIndices: sq, sim };
    });

    const finalSquadsRaw = evalFinalState(bestState.tuple, bestState.squads);

    // Pick best among [post-Step-D bestState, pre-Step-D coordinated state, runnerUpState, naive baseline]
    // on held-out finalRuns (deduped by allocKey; identical squads hit simCache in 0ms).
    let winningRaw = finalSquadsRaw;
    let winningMetric = batchMetric(finalSquadsRaw.map((x) => x.sim));
    const bestAllocKey = allocKeyOf(bestState.tuple, bestState.squads);
    const testedFinalKeys = new Set([bestAllocKey]);
    const extraFinalists = [preLocalSearchState, runnerUpState];
    if (topFinalistsK1 && topFinalistsK1.length) {
      topFinalistsK1.sort((a, b) => b.metric - a.metric);
      for (let ti = 0; ti < Math.min(3, topFinalistsK1.length); ti++) {
        extraFinalists.push(topFinalistsK1[ti]);
      }
    }
    for (let fi = 0; fi < extraFinalists.length; fi++) {
      const cand = extraFinalists[fi];
      if (!cand) continue;
      const ck = allocKeyOf(cand.tuple, cand.squads);
      if (testedFinalKeys.has(ck)) continue;
      testedFinalKeys.add(ck);
      const candRaw = evalFinalState(cand.tuple, cand.squads);
      const candMetric = batchMetric(candRaw.map((x) => x.sim));
      if (candMetric > winningMetric + 1e-9) {
        winningRaw = candRaw;
        winningMetric = candMetric;
      }
    }

    // Smart baseline evaluation: 0 ms cache hit when overlapping; fast 6-run CRN check otherwise,
    // upgrading to full finalRuns whenever baseline is competitive so fallback & delta >= 0 hold strictly.
    const baselineKey = allocKeyOf(baselineThemesIdx, baselineSquads);
    let baselineFinalSims;
    let baselineFullPrecision = false;
    if (testedFinalKeys.has(baselineKey)) {
      baselineFinalSims = baselineSquads.map((sq, q) =>
        evalSquadSim(allowedThemes[baselineThemesIdx[q]], sq, finalRuns, 2)
      );
      baselineFullPrecision = true;
    } else if (isPreview) {
      const prevBaseRuns = Math.min(finalRuns, 4);
      baselineFinalSims = baselineSquads.map((sq, q) =>
        evalSquadSim(allowedThemes[baselineThemesIdx[q]], sq, prevBaseRuns, 2)
      );
    } else {
      const fastBaseRuns = Math.min(finalRuns, 6);
      baselineFinalSims = baselineSquads.map((sq, q) => {
        const th = allowedThemes[baselineThemesIdx[q]];
        const fullCk = `2|${finalRuns}|${th}|${squadSigKey(sq)}`;
        const cachedFull = simCache.get(fullCk);
        return cachedFull || evalSquadSim(th, sq, fastBaseRuns, 2);
      });
      if (fastBaseRuns === finalRuns) {
        baselineFullPrecision = true;
      } else {
        const fastBaseMetric = batchMetric(baselineFinalSims);
        let winShard = 0, winFloor = 0, baseShard = 0, baseFloor = 0;
        for (let q = 0; q < winningRaw.length; q++) {
          winShard += winningRaw[q].sim.shardEq || 0;
          winFloor += winningRaw[q].sim.avgFloor || 0;
          baseShard += baselineFinalSims[q]?.shardEq || 0;
          baseFloor += baselineFinalSims[q]?.avgFloor || 0;
        }
        if (fastBaseMetric > winningMetric * 0.985 || baseShard > winShard || baseFloor > winFloor) {
          baselineFinalSims = baselineSquads.map((sq, q) =>
            evalSquadSim(allowedThemes[baselineThemesIdx[q]], sq, finalRuns, 2)
          );
          baselineFullPrecision = true;
        }
      }
    }
    if (baselineFullPrecision) {
      const finalBaselineMetric = batchMetric(baselineFinalSims);
      if (finalBaselineMetric > winningMetric + 1e-9) {
        winningRaw = baselineSquads.map((sq, q) => ({
          q,
          ti: baselineThemesIdx[q],
          theme: allowedThemes[baselineThemesIdx[q]],
          memberIndices: sq,
          sim: baselineFinalSims[q]
        }));
      }
    }

    // Preserve exact bay order when bayLocked; otherwise order winning squads cleanly by objective value descending
    if (!isBayLocked) {
      winningRaw.sort((a, b) => {
        const diff = singleSimObjVal(b.sim) - singleSimObjVal(a.sim);
        if (Math.abs(diff) > 1e-9) return diff;
        return ((b.sim.riskScore ?? b.sim.avgFloor) - (a.sim.riskScore ?? a.sim.avgFloor)) || (b.sim.avgFloor - a.sim.avgFloor) || (b.sim.shardEq - a.sim.shardEq);
      });
    }

    // Build human-readable per-squad coordination reason + transparent per-mon matchup diagnostics
    const finalAssignedSet = new Set();
    const squadsOut = winningRaw.map((entry, idx) => {
      const { ti, theme, memberIndices, sim } = entry;
      for (let i = 0; i < memberIndices.length; i++) finalAssignedSet.add(memberIndices[i]);
      const squadSpecs = memberIndices.map((ci) => uniqueSpecs[ci]);
      const matchups = squadSpecs.map((sp) => getUndergroundMatchupSummary(sp, theme, { maxWildDex }));
      const avgSelfScore = memberIndices.reduce((acc, ci) => acc + rawScoreMat[ci][ti], 0) / Math.max(1, memberIndices.length);
      let avgOtherScore = avgSelfScore;
      if (nThemes > 1) {
        let sumOther = 0;
        let cntOther = 0;
        for (let i = 0; i < memberIndices.length; i++) {
          const ci = memberIndices[i];
          for (let ot = 0; ot < nThemes; ot++) {
            if (ot === ti) continue;
            sumOther += rawScoreMat[ci][ot];
            cntOther++;
          }
        }
        avgOtherScore = cntOther ? sumOther / cntOther : avgSelfScore;
      }
      const edgeDelta = avgSelfScore - avgOtherScore;
      const specBestCount = memberIndices.filter((ci) => bestThemeIdx[ci] === ti).length;
      const bayInfo = isBayLocked ? activeLockedBays[idx] : null;
      let reason;
      if (bayInfo) {
        reason = `实机槽#${bayInfo.bay + 1} 锁定联排 · 均推 ${sim.avgFloor}F · 预计 ${sim.shardEq} 碎（${sim.sph}/时）`;
      } else if (specBestCount >= 2 && edgeDelta > 0.5) {
        reason = `主题专精匹配（${specBestCount}/${memberIndices.length} 只为最佳主题）· 均推 ${sim.avgFloor}F · 预计 ${sim.shardEq} 碎`;
      } else if (edgeDelta > 0.25) {
        reason = `跨队互补最优（属性克制优势）· 均推 ${sim.avgFloor}F · ${sim.sph}/时`;
      } else if (objective === "floor") {
        reason = `推层深度统筹分配 · 均推 ${sim.avgFloor}F（最高 ${sim.maxFloor}F）`;
      } else if (objective === "sph") {
        reason = `高效率刷碎片统筹 · ${sim.sph} 碎/时 · 约 ${sim.durationMin} 分钟`;
      } else if (objective === "loot") {
        reason = `单批总掉落统筹最大化 · 预计 ${sim.shardEq} 等效碎`;
      } else {
        reason = `全局多队统筹分配（避免主力冲突）· 均推 ${sim.avgFloor}F · ${sim.shardEq} 碎`;
      }
      const outEntry = {
        theme,
        squad: squadSpecs,
        matchups,
        sim,
        reason,
        synergyScore: Math.round(avgSelfScore * 100) / 100,
        synergyEdge: Math.round(edgeDelta * 100) / 100
      };
      if (bayInfo) {
        outEntry.bay = bayInfo.bay;
        outEntry.bayLocked = true;
      }
      return outEntry;
    });

    // Aggregate exact combined batch loot across all K squads
    const firstLoot = squadsOut[0]?.sim?.loot || ugExpectedLoot(fromFloor - 1, fromFloor, {
      megaUnlocked, kalosDone, remainingMegaStones, stoneDry, arceusUnlocked, remainingPlates
    });
    const totalGeodes = [0, 0, 0, 0, 0];
    const totalItems = {};
    for (const k of Object.keys(firstLoot.items || {})) totalItems[k] = 0;
    let sumMoney = 0, sumFightMoney = 0, sumWallMoney = 0;
    let sumDirectShards = 0, sumGeodeShardEq = 0, sumShardEq = 0;
    let sumFossils = 0, sumPlates = 0, sumGuards = 0, sumFloorsCleared = 0;
    let sumFloor = 0, minAvgFloor = Infinity, maxPeakFloor = 0;
    let sumSph = 0, sumDur = 0, maxDur = 0;
    let noMegaProb = 1, sumMegaExpected = 0;
    const plateBoostTypesSet = new Set();

    for (let q = 0; q < squadsOut.length; q++) {
      const sq = squadsOut[q];
      const s = sq.sim;
      const lt = s.loot;
      sumFloor += s.avgFloor;
      if (s.avgFloor < minAvgFloor) minAvgFloor = s.avgFloor;
      if (s.maxFloor > maxPeakFloor) maxPeakFloor = s.maxFloor;
      sumSph += s.sph;
      sumDur += s.durationMin;
      if (s.durationMin > maxDur) maxDur = s.durationMin;
      const thObj = TABLES.underground?.themes?.[sq.theme];
      if (thObj && Array.isArray(thObj.types)) {
        for (const tp of thObj.types) {
          if (tp !== "normal") plateBoostTypesSet.add(tp);
        }
      }
      if (!lt) continue;
      sumMoney += lt.money || 0;
      sumFightMoney += lt.fightMoney || 0;
      sumWallMoney += lt.wallMoney || 0;
      sumDirectShards += lt.directShards || 0;
      sumGeodeShardEq += lt.geodeShardEq || 0;
      sumShardEq += lt.shardEq || 0;
      sumFossils += lt.fossils || 0;
      sumPlates += lt.plates || 0;
      sumGuards += lt.guards || 0;
      sumFloorsCleared += lt.floorsCleared || 0;
      for (let t = 0; t < 5; t++) totalGeodes[t] += lt.geodes?.[t] || 0;
      for (const k of Object.keys(totalItems)) totalItems[k] += lt.items?.[k] || 0;
      const pMega = lt.megaStoneChance || 0;
      noMegaProb *= Math.max(0, 1 - pMega);
      sumMegaExpected += pMega;
    }

    const nOut = squadsOut.length;
    const avgFloorExact = nOut ? Math.round((sumFloor / nOut) * 10) / 10 : 0;
    const avgFloor = nOut ? Math.round(sumFloor / nOut) : 0;
    const avgDurationMin = nOut ? Math.round(sumDur / nOut) : 0;
    const roundedGeodes = totalGeodes.map((v) => Math.round(v * 100) / 100);
    const totalGems = Math.round((totalGeodes[0] + totalGeodes[1] + totalGeodes[2] + totalGeodes[3] + totalGeodes[4]) * 100) / 100;
    const totalNonSupremeGems = Math.round((totalGeodes[0] + totalGeodes[1] + totalGeodes[2] + totalGeodes[3]) * 100) / 100;
    const cappedPlates = arceusUnlocked ? Math.round(Math.min(remainingPlates, sumPlates) * 100) / 100 : 0;
    const batchMegaStoneChance = (megaUnlocked && kalosDone && remainingMegaStones > 0)
      ? Math.round((1 - noMegaProb) * 1000) / 1000
      : 0;
    const batchMegaStones = (megaUnlocked && kalosDone && remainingMegaStones > 0)
      ? Math.round(Math.min(remainingMegaStones, sumMegaExpected) * 1000) / 1000
      : 0;
    const roundedDirectShards = Math.round(sumDirectShards * 10) / 10;
    const selectedThemes = squadsOut.map((sq) => sq.theme);
    const uniqueThemes = Array.from(new Set(selectedThemes));
    const selectedThemeSet = new Set(uniqueThemes);

    const totalLoot = {
      fromFloor,
      toFloor: avgFloor,
      avgFloor,
      floorsCleared: Math.round(sumFloorsCleared * 10) / 10,
      guards: Math.round(sumGuards * 10) / 10,
      mult: firstLoot.mult,
      rollMult: firstLoot.rollMult,
      startBonus: firstLoot.startBonus,
      money: Math.round(sumMoney),
      fightMoney: Math.round(sumFightMoney),
      wallMoney: Math.round(sumWallMoney),
      shards: roundedDirectShards,
      directShards: roundedDirectShards,
      geodeShardEq: Math.round(sumGeodeShardEq),
      shardEq: Math.round(sumShardEq),
      geodes: roundedGeodes,
      gems: totalGems,
      gemsNonSupreme: totalNonSupremeGems,
      fossils: Math.round(sumFossils * 100) / 100,
      plates: cappedPlates,
      plateBoostTypes: Array.from(plateBoostTypesSet),
      megaStoneChance: batchMegaStoneChance,
      megaStones: batchMegaStones,
      totalSph: Math.round(sumSph),
      avgDurationMin,
      maxDurationMin: maxDur,
      items: Object.fromEntries(Object.entries(totalItems).map(([k, v]) => [k, Math.round(v * 100) / 100]))
    };

    const summary = {
      squadCount: nOut,
      requestedSquadCount,
      clampedReason,
      totalMons: squadsOut.reduce((a, sq) => a + sq.squad.length, 0),
      avgFloor,
      avgFloorExact,
      minFloor: Number.isFinite(minAvgFloor) ? minAvgFloor : 0,
      maxFloor: maxPeakFloor,
      totalShardEq: totalLoot.shardEq,
      totalSph: totalLoot.totalSph,
      avgDurationMin,
      maxDurationMin: maxDur,
      fromFloor,
      maxWildDex,
      objective,
      allowDuplicateThemes,
      bayLocked: isBayLocked,
      assignedBays: isBayLocked ? activeLockedBays.slice() : null,
      selectedThemes,
      uniqueThemes
    };

    // Theme diagnostics: skippedThemes + themeEvaluations across all 6 canonical themes
    const profileByTheme = new Map(themeProfiles.map((p) => [p.theme, p]));
    const skippedThemes = [];
    const themeEvaluations = UG_THEMES.map((theme) => {
      const selected = selectedThemeSet.has(theme);
      const excluded = !allowedSet.has(theme);
      const prof = profileByTheme.get(theme);
      const estAvgFloor = prof?.sim?.avgFloor || 0;
      const estShardEq = prof?.sim?.shardEq || 0;
      const estSph = prof?.sim?.sph || 0;
      if (!selected) {
        if (isBayLocked) {
          skippedThemes.push({
            theme,
            reason: "not_queued",
            detail: "当前空闲槽位未分配此主题"
          });
        } else if (excluded) {
          skippedThemes.push({
            theme,
            reason: "user_excluded",
            detail: "已由用户手动排除"
          });
        } else {
          skippedThemes.push({
            theme,
            reason: "auto_dropped",
            detail: `自动择优未入选（单队参考均 ${estAvgFloor}F / ${estShardEq} 碎，综合收益低于入选主题）`,
            estAvgFloor,
            estShardEq,
            estSph
          });
        }
      }
      return { theme, selected, excluded, estAvgFloor, estShardEq, estSph };
    });

    // Baseline comparison against naive sequential greedy
    const baseAvgFloorExact = baselineFinalSims.length
      ? Math.round((baselineFinalSims.reduce((a, s) => a + s.avgFloor, 0) / baselineFinalSims.length) * 10) / 10
      : 0;
    const baseAvgFloor = Math.round(baseAvgFloorExact);
    const baseShardEq = Math.round(baselineFinalSims.reduce((a, s) => a + s.shardEq, 0));
    const baseSph = Math.round(baselineFinalSims.reduce((a, s) => a + s.sph, 0));
    const baselineComparison = {
      baselineThemes: baselineThemesIdx.map((ti) => allowedThemes[ti]),
      baselineAvgFloor: baseAvgFloor,
      baselineAvgFloorExact: baseAvgFloorExact,
      baselineShardEq: baseShardEq,
      baselineSph: baseSph,
      avgFloorDelta: Math.round((avgFloorExact - baseAvgFloorExact) * 10) / 10,
      shardEqDelta: totalLoot.shardEq - baseShardEq,
      sphDelta: totalLoot.totalSph - baseSph
    };

    // Bench candidates (unassigned from activePool, sorted by best score across allowedThemes)
    const bench = activePool
      .filter((ci) => !finalAssignedSet.has(ci))
      .map((ci) => {
        const bTi = bestThemeIdx[ci] >= 0 ? bestThemeIdx[ci] : 0;
        const themeScores = {};
        for (let ti = 0; ti < nThemes; ti++) {
          themeScores[allowedThemes[ti]] = Math.round(rawScoreMat[ci][ti] * 100) / 100;
        }
        return {
          spec: uniqueSpecs[ci],
          bestTheme: allowedThemes[bTi],
          bestScore: Math.round(rawScoreMat[ci][bTi] * 100) / 100,
          margin: Math.round(themeMargin[ci] * 100) / 100,
          themeScores
        };
      })
      .sort((a, b) => b.bestScore - a.bestScore)
      .slice(0, 18);

    // Optional next-wave preview (reuses parent Wave 1 synergy matrices & simCache!)
    let nextWavePreview = null;
    if (Array.isArray(opts?.previewNextBays) && opts.previewNextBays.length > 0 && !opts?._isNextWavePreview) {
      const wave1GodGroups = new Set(excludedGodGroups);
      if (opts?.previewExcludeAssigned !== false) {
        for (const ci of finalAssignedSet) {
          const gk = ugGodGroupKey(uniqueSpecs[ci]);
          if (gk) wave1GodGroups.add(gk);
        }
      }
      const nextSpecs = opts?.previewExcludeAssigned === false
        ? uniqueSpecs
        : uniqueSpecs.filter((sp, ci) => {
          if (finalAssignedSet.has(ci)) return false;
          const gk = ugGodGroupKey(sp);
          return !(gk && wave1GodGroups.has(gk));
        });
      nextWavePreview = optimizeUndergroundBatch(nextSpecs, {
        ...opts,
        assignedBays: opts.previewNextBays,
        assignedThemes: null,
        previewNextBays: null,
        excludeUids: null,
        excludeGodGroups: wave1GodGroups,
        runs: Math.min(finalRuns, Math.max(6, Number(opts?.previewRuns) || 10)),
        _isNextWavePreview: true,
        _parentCtx: {
          refFloor,
          maxWildDex,
          fromFloor,
          userSeed,
          defaultShinyBonus,
          bySigTheme: bySigThemeOut,
          simCache
        }
      });
    }

    return {
      squads: squadsOut,
      totalLoot,
      summary,
      skippedThemes,
      themeEvaluations,
      baselineComparison,
      bench,
      nextWavePreview,
      allowDuplicateThemes,
      bayLocked: isBayLocked,
      objective
    };
  }

  // =========================================================
  // v0.6.32 Candy Factory (糖果塔) Lightweight Real-Physics Simulator
  // =========================================================
  const CANDY_TYPES = [
    "normal", "fire", "water", "grass", "electric", "ice",
    "fighting", "poison", "ground", "flying", "psychic", "bug",
    "rock", "ghost", "dragon", "dark", "steel", "fairy"
  ];
  const CANDY_TYPE_SET = new Set(CANDY_TYPES);
  const _candyPoolCache = new Map();
  let _candyBabySet = null;
  let _candyLegendSet = null;

  function candyPoolOf(typeKey, cap) {
    const canonType = typeof typeKey === "string" ? typeKey.trim().toLowerCase() : "";
    if (!CANDY_TYPE_SET.has(canonType)) return [];
    const dexCap = Math.max(151, Math.min(721, Math.floor(Number(cap) || 721)));
    const ck = `${canonType}|${dexCap}`;
    if (_candyPoolCache.has(ck)) return _candyPoolCache.get(ck);
    if (!_candyBabySet) _candyBabySet = new Set(settings.baby || []);
    if (!_candyLegendSet) _candyLegendSet = new Set(settings.legend || []);
    const nextMap = settings.next || {};
    const teamSize = settings.CANDY_RUN?.TEAM ?? 6;
    const pool = [];
    for (let id = 1; id <= dexCap; id++) {
      if (_candyBabySet.has(id) || _candyLegendSet.has(id)) continue;
      const d = TABLES.dex[id];
      if (!d || d.l || !Array.isArray(d.t) || d.t.indexOf(canonType) < 0) continue;
      pool.push(id);
    }
    const finalStage = pool.filter((id) => !(nextMap[id] && nextMap[id] <= dexCap));
    const pick = finalStage.length >= teamSize ? finalStage : pool;
    let out = pick;
    if (!out.length) {
      const nextCap = [151, 251, 386, 493, 649, 721].find((c) => c > dexCap);
      out = nextCap ? candyPoolOf(canonType, nextCap) : [];
    }
    _candyPoolCache.set(ck, out);
    return out;
  }

  function candyFloorStats(floor) {
    const c = settings.CANDY_RUN || {};
    const curve = Array.isArray(c.CURVE) && c.CURVE.length >= 2 ? c.CURVE : [[1, 80], [56, 100]];
    let lv = curve[curve.length - 1][1];
    if (floor <= curve[0][0]) {
      lv = curve[0][1];
    } else {
      for (let i = 1; i < curve.length; i++) {
        const [f0, l0] = curve[i - 1];
        const [f1, l1] = curve[i];
        if (floor <= f1) {
          lv = f1 === f0 ? l1 : Math.floor(l0 + (floor - f0) * (l1 - l0) / (f1 - f0));
          break;
        }
      }
    }
    lv = Math.min(100, Math.max(1, Math.floor(lv)));
    const rankFrom = c.RANK_FROM ?? 60;
    const rankEvery = c.RANK_EVERY ?? 5;
    const rankMax = settings.UNDERGROUND?.RANK_MAX ?? 5;
    const overAfter = c.OVER_AFTER ?? 0.04;
    const rank = floor < rankFrom ? 0 : Math.min(rankMax, 1 + Math.floor((floor - rankFrom) / rankEvery));
    const overStart = rankFrom + (rankMax - 1) * rankEvery;
    const statMult = 1 + overAfter * Math.max(0, floor - overStart);
    return { level: lv, rank, statMult };
  }

  function candyRareCandies(clearedFloor) {
    const n = Math.max(0, Math.floor(Number(clearedFloor) || 0));
    const c = settings.CANDY_RUN || {};
    const at = c.SB_AT ?? 10;
    const every = c.SB_EVERY ?? 10;
    const slowAt = c.SB_SLOW ?? 30;
    const slowEvery = c.SB_SLOW_EVERY ?? 20;
    const sbN = c.SB_N ?? 5;
    const sbDay = c.SB_DAY == null ? Infinity : Number(c.SB_DAY);
    if (n < at) return 0;
    const early = Math.floor(Math.min(n, slowAt) / every);
    const late = n > slowAt ? Math.floor((n - slowAt) / slowEvery) : 0;
    return Math.min(sbDay, (early + late) * sbN);
  }

  function candyDailyFloorIds(day, pick, floor, teamSize) {
    let hash = 2166136261;
    const key = `candy|${day}|${floor}`;
    for (let i = 0; i < key.length; i++) {
      hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
    }
    let s = (hash >>> 0) % 2147483647 || 1;
    const ids = new Array(teamSize);
    for (let i = 0; i < teamSize; i++) {
      s = (s * 16807) % 2147483647;
      ids[i] = pick[Math.floor((s / 2147483647) * pick.length)];
    }
    return ids;
  }

  function simulateCandyTower(typeKey, squadSpecs, runs, opts) {
    const canonType = typeof typeKey === "string" ? typeKey.trim().toLowerCase() : "";
    const nRuns = Math.max(1, Math.floor(Number(runs) || 12));
    const fromFloor = Math.max(1, Math.min(1000, Math.floor(Number(opts?.fromFloor) || 1)));
    const maxFloorCap = Math.min(1000, Math.max(fromFloor, Math.floor(Number(opts?.maxFloor) || Math.max(200, fromFloor + 150))));
    const dexCap = Math.max(151, Math.min(721, Math.floor(Number(opts?.maxDex ?? opts?.cap) || 721)));
    const validSquad = (squadSpecs || []).filter((sp) => sp && TABLES.dex[sp.id]).slice(0, 6);
    const pickPool = candyPoolOf(canonType, dexCap);
    if (!pickPool.length || !validSquad.length) {
      return {
        valid: false,
        typeKey: canonType,
        fromFloor,
        avgFloor: 0,
        avgFloorExact: 0,
        p20Floor: 0,
        maxFloor: 0,
        minFloor: 0,
        avgCandy: 0,
        runs: 0
      };
    }

    const autoSwitch = !(opts && opts.autoSwitch === false);
    // Live v0.6.332 WEATHER.nightHere returns false in Tower / CandyRun (adv.tower is truthy).
    const isNight = false;
    const defaultShinyBonus = opts?.defaultShinyBonus ?? 0.1;
    const dayStr = opts?.day ? String(opts.day) : null;
    const campStep = settings.CANDY_RUN?.CAMP ?? 5;
    const teamSize = settings.CANDY_RUN?.TEAM ?? 6;
    const hpBoost = settings.combat?.HP_BOOST ?? 1.1;
    const foeDmgScale = settings.combat?.ENEMY_DAMAGE?.trainer ?? 0.9;
    const critChance = settings.combat?.CRIT_CHANCE ?? (1 / 24);
    const doubleChance = opts?.doubleChance !== undefined ? Math.max(0, Math.min(1, Number(opts.doubleChance) || 0)) : 0.30;

    const allyTemplates = validSquad.map((sp, i) => {
      const lv = Math.min(100, Math.max(1, Math.floor(Number(sp.level) || 100)));
      const effShinyBonus = resolveShinyBonus(sp, defaultShinyBonus);
      const isShiny = Boolean(sp.shiny);
      return {
        uid: i,
        id: sp.id,
        level: lv,
        rank: Math.min(5, Math.max(0, Math.floor(Number(sp.rank) || 0))),
        shiny: isShiny,
        shinyBonus: effShinyBonus,
        hpMult: hpBoost,
        taste: sp.taste || null,
        tastePct: sp.tastePct || 0,
        tasteStat: sp.tasteStat || null,
        isNight,
        ban: sp.ban || null,
        types: TABLES.dex[sp.id].t,
        st: computeStats({
          id: sp.id,
          level: lv,
          rank: Math.min(5, Math.max(0, Math.floor(Number(sp.rank) || 0))),
          shiny: isShiny,
          shinyBonus: effShinyBonus,
          hpMult: hpBoost,
          taste: sp.taste || null,
          tastePct: sp.tastePct || 0,
          tasteStat: sp.tasteStat || null
        }),
        pool: buildMovePool(sp.id, lv, null, isNight, sp.ban)
      };
    });

    let typeHash = 23;
    for (let i = 0; i < canonType.length; i++) typeHash = (typeHash * 31 + canonType.charCodeAt(i)) >>> 0;
    const seedOffset = opts && Number.isFinite(Number(opts.seedOffset)) ? (Math.floor(Number(opts.seedOffset)) >>> 0) : 0;
    const baseSeed = (opts?.seed !== undefined && opts?.seed !== null)
      ? (opts.seed >>> 0)
      : (typeHash * 7919 + fromFloor * 131 + nRuns * 37 + dexCap * 7 + (autoSwitch ? 11 : 19) + (isNight ? 43 : 0) + seedOffset) >>> 0;
    const rand = mulberry32(baseSeed);

    const foeTplCache = new Map();
    const getFoeTpl = (fid, lv, fRank, sMult) => {
      const fk = `${fid}|${lv}|${fRank}|${sMult}|${isNight ? 1 : 0}`;
      let tpl = foeTplCache.get(fk);
      if (!tpl) {
        tpl = {
          fk,
          id: fid,
          level: lv,
          rank: fRank,
          hpMult: hpBoost,
          statMult: sMult,
          isNight,
          types: TABLES.dex[fid].t,
          st: computeStats({ id: fid, level: lv, rank: fRank, shiny: false, hpMult: hpBoost, statMult: sMult }),
          pool: buildMovePool(fid, lv, null, isNight)
        };
        foeTplCache.set(fk, tpl);
      }
      return tpl;
    };

    const oaCache = new Map();
    const cachedOa = (ally, foe) => {
      let byFoe = oaCache.get(ally.uid);
      if (!byFoe) {
        byFoe = new Map();
        oaCache.set(ally.uid, byFoe);
      }
      let sc = byFoe.get(foe._fk);
      if (sc === undefined) {
        sc = matchupScore2v2(ally, foe);
        byFoe.set(foe._fk, sc);
      }
      return sc;
    };

    const dailyIdsCache = dayStr ? new Map() : null;
    const getFloorFoeIds = (floor) => {
      if (dailyIdsCache) {
        let ids = dailyIdsCache.get(floor);
        if (!ids) {
          ids = candyDailyFloorIds(dayStr, pickPool, floor, teamSize);
          dailyIdsCache.set(floor, ids);
        }
        return ids;
      }
      const ids = new Array(teamSize);
      for (let i = 0; i < teamSize; i++) {
        ids[i] = pickPool[Math.floor(rand() * pickPool.length)];
      }
      return ids;
    };

    const resistMult = (tgt, status) => {
      if (!RESIST_ON[status]) return 1;
      return Math.max(0.25, Math.pow(0.6, tgt.battleSr || 0));
    };
    const inflict = (tgt, rawStatus) => {
      const st = rawStatus === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : rawStatus;
      if (!canGetStatus(tgt, st)) return false;
      if (st === "confusion") {
        tgt.confused = 2 + Math.floor(rand() * 4);
        return true;
      }
      tgt.status = st;
      tgt.bit = 0;
      tgt.sleep = st === "sleep" ? 1 + Math.floor(rand() * 3) : 0;
      if (RESIST_ON[st]) tgt.battleSr = (tgt.battleSr || 0) + 1;
      return true;
    };
    const doHit = (att, tgt, forcedMv, scale) => {
      const mv = forcedMv || bestMoveSingle(att, tgt);
      if (mv.p <= 0) return 0;
      if (att.missedPrev) att.missedPrev = false;
      else if (rand() * 100 > mv.a) { att.missedPrev = true; return 0; }
      const eff = mv.typeless ? 1 : typeEff(mv.t, tgt.types);
      if (eff === 0) return 0;
      const hpArr = mv.typeless ? null : moveHitPowers(mv, rand);
      let dmg = 0;
      if (hpArr) {
        let rem = tgt.hp;
        for (let i = 0; i < hpArr.length && rem > 0; i++) {
          let hd = calcHit(att, tgt, mv, hpArr[i], eff, rand() < critChance, 0.85 + rand() * 0.15);
          if (scale !== 1) hd = Math.max(1, Math.round(hd * scale));
          dmg += hd; rem -= hd;
        }
      } else {
        dmg = calcHit(att, tgt, mv, mv.p, eff, rand() < critChance, 0.85 + rand() * 0.15);
        if (scale !== 1) dmg = Math.max(1, Math.round(dmg * scale));
      }
      const dealt = Math.min(tgt.hp, dmg);
      tgt.hp -= dealt;
      if (mv.dr && dealt > 0 && att.hp > 0) att.hp = Math.min(att.st.hp, att.hp + Math.max(1, Math.ceil(att.st.hp * mv.dr)));
      if (dealt > 0 && tgt.hp > 0) {
        applyCureOnHit(mv, dealt, tgt);
        if (tgt.status === "freeze" && mv.t === "fire") tgt.status = null;
        if (mv.st) {
          const stKey = mv.st[0] === "tri" ? ["burn", "paralysis", "freeze"][Math.floor(rand() * 3)] : mv.st[0];
          if (rand() * 100 < mv.st[1] * resistMult(tgt, stKey)) inflict(tgt, stKey);
        }
      }
      return dealt;
    };

    const clearedList = new Array(nRuns);
    let sumFloor = 0, sumCandy = 0, maxFloor = 0, minFloor = 1000;
    const queue = [];
    const cmpQueue = (a, b) => (b.spe - a.spe) || (rand() - 0.5);

    for (let r = 0; r < nRuns; r++) {
      const allies = allyTemplates.map((t) => ({
        uid: t.uid, id: t.id, level: t.level, rank: t.rank, shiny: t.shiny, shinyBonus: t.shinyBonus,
        hpMult: t.hpMult, taste: t.taste, tastePct: t.tastePct, tasteStat: t.tasteStat, isNight: t.isNight, ban: t.ban,
        types: t.types, st: t.st, pool: t.pool,
        isFoe: false, hp: t.st.hp, status: null, confused: 0, sleep: 0, bit: 0, missedPrev: false, battleSr: 0
      }));
      const healAll = () => {
        for (let i = 0; i < allies.length; i++) {
          const a = allies[i];
          a.hp = a.st.hp; a.status = null; a.confused = 0; a.sleep = 0; a.bit = 0; a.missedPrev = false; a.battleSr = 0;
        }
      };

      let cleared = fromFloor - 1;
      for (let f = fromFloor; f <= maxFloorCap; f++) {
        if (f % campStep === 0) {
          healAll();
          cleared = f;
          continue;
        }

        // Per-battle reset (live xa(): clears confusion, missedPrev, per-battle status resist)
        let aliveAllyCount = 0;
        for (let i = 0; i < allies.length; i++) {
          allies[i].confused = 0;
          allies[i].missedPrev = false;
          allies[i].battleSr = 0;
          if (allies[i].hp > 0) aliveAllyCount++;
        }
        if (!aliveAllyCount) break;

        const { level: fLv, rank: fRank, statMult: fMult } = candyFloorStats(f);
        const foeIds = getFloorFoeIds(f);
        const foes = new Array(foeIds.length);
        for (let fi = 0; fi < foeIds.length; fi++) {
          const tpl = getFoeTpl(foeIds[fi], fLv, fRank, fMult);
          foes[fi] = {
            uid: 100 + fi, _fk: tpl.fk, id: tpl.id, level: tpl.level, rank: tpl.rank,
            hpMult: tpl.hpMult, statMult: tpl.statMult, isNight: tpl.isNight,
            types: tpl.types, st: tpl.st, pool: tpl.pool,
            isFoe: true, hp: tpl.st.hp, status: null, confused: 0, sleep: 0, bit: 0, missedPrev: false, battleSr: 0
          };
        }

        const slots = (aliveAllyCount >= 2 && foes.length >= 2 && rand() < doubleChance) ? 2 : 1;
        let foeCursor = 0;
        const activeAllies = [];
        const activeFoes = [];

        const syncSlots = () => {
          for (let i = activeFoes.length - 1; i >= 0; i--) {
            if (activeFoes[i].hp <= 0) activeFoes.splice(i, 1);
          }
          while (activeFoes.length < slots && foeCursor < foes.length) {
            if (foes[foeCursor].hp > 0) activeFoes.push(foes[foeCursor]);
            foeCursor++;
          }
          if (!activeFoes.length) return false;

          for (let i = activeAllies.length - 1; i >= 0; i--) {
            if (activeAllies[i].hp <= 0) activeAllies.splice(i, 1);
          }
          let livingAllies = 0;
          for (let i = 0; i < allies.length; i++) if (allies[i].hp > 0) livingAllies++;
          if (!livingAllies) return false;

          if (!autoSwitch) {
            for (let i = 0; i < allies.length && activeAllies.length < slots; i++) {
              const a = allies[i];
              if (a.hp > 0 && activeAllies.indexOf(a) < 0) activeAllies.push(a);
            }
            return activeAllies.length > 0 && activeFoes.length > 0;
          }

          // autoSwitch: pick best 1..slots alive allies via cached live Oa + 0.1 stay-in hysteresis
          const want = Math.min(slots, livingAllies);
          const prevActive = activeAllies.slice();
          const chosen = [];
          for (let s = 0; s < want; s++) {
            const refFoe = activeFoes[Math.min(s, activeFoes.length - 1)];
            let bestA = null;
            let bestSc = -Infinity;
            for (let i = 0; i < allies.length; i++) {
              const a = allies[i];
              if (a.hp <= 0 || chosen.indexOf(a) >= 0) continue;
              let sc = cachedOa(a, refFoe);
              if (activeFoes.length === 2) {
                sc = (sc + cachedOa(a, activeFoes[1 - Math.min(s, 1)])) * 0.5;
              }
              if (prevActive.indexOf(a) >= 0) sc += 0.1;
              if (sc > bestSc) { bestSc = sc; bestA = a; }
            }
            if (bestA) chosen.push(bestA);
          }
          for (let i = 0; i < prevActive.length; i++) {
            if (chosen.indexOf(prevActive[i]) < 0) prevActive[i].confused = 0;
          }
          activeAllies.length = 0;
          for (let i = 0; i < chosen.length; i++) activeAllies.push(chosen[i]);
          return activeAllies.length > 0 && activeFoes.length > 0;
        };

        let turn = 0;
        let calmRounds = 0;
        let needSync = true;
        let roundActive = false;
        let wonFloor = false;

        const preStatus = (u) => {
          if (u.status === "sleep") { if (u.sleep > 0) { u.sleep--; return true; } u.status = null; }
          else if (u.status === "freeze") { if (rand() >= 0.2) return true; u.status = null; }
          else if (u.status === "paralysis") { u.bit++; if (rand() < 0.25) return true; }
          if (u.confused) {
            if (--u.confused <= 0) u.confused = 0;
            else if (rand() < 0.33) {
              const sd = Math.max(1, Math.floor((2 * u.level / 5 + 2) * 40 * u.st.atk / Math.max(1, u.st.def) / 50 + 2));
              u.hp = Math.max(0, u.hp - sd);
              roundActive = true;
              return true;
            }
          }
          return false;
        };
        const postStatus = (u) => {
          if (u.hp <= 0) return;
          if (u.status === "paralysis") {
            if (u.bit >= 3) { u.status = null; u.bit = 0; }
          } else if (u.status === "burn" || u.status === "poison") {
            u.hp = Math.max(0, u.hp - Math.max(1, Math.floor(u.st.hp / 8)));
            roundActive = true;
            if (++u.bit >= 5 && u.hp > 0) { u.status = null; u.bit = 0; }
          }
        };

        while (true) {
          if (needSync) {
            if (!syncSlots()) {
              wonFloor = foes.every((fo) => fo.hp <= 0);
              break;
            }
            needSync = false;
          }
          if (calmRounds > 8 || turn >= 200) {
            let aCur = 0, aMax = 0, fCur = 0, fMax = 0;
            for (let i = 0; i < allies.length; i++) { aCur += Math.max(0, allies[i].hp); aMax += Math.max(1, allies[i].st.hp); }
            for (let i = 0; i < foes.length; i++) { fCur += Math.max(0, foes[i].hp); fMax += Math.max(1, foes[i].st.hp); }
            wonFloor = (aCur / Math.max(1, aMax)) > (fCur / Math.max(1, fMax));
            break;
          }
          turn++;
          roundActive = false;

          queue.length = 0;
          for (let i = 0; i < activeAllies.length; i++) {
            const u = activeAllies[i];
            if (u.hp > 0) queue.push({ u, spe: u.st.spe * (u.status === "paralysis" ? 0.25 : 1) });
          }
          for (let i = 0; i < activeFoes.length; i++) {
            const u = activeFoes[i];
            if (u.hp > 0) queue.push({ u, spe: u.st.spe * (u.status === "paralysis" ? 0.25 : 1) });
          }
          queue.sort(cmpQueue);

          let anyKO = false;
          for (let qi = 0; qi < queue.length; qi++) {
            const u = queue[qi].u;
            if (u.hp <= 0) continue;
            const oppActive = u.isFoe ? activeAllies : activeFoes;
            const oppSide = u.isFoe ? allies : foes;
            const scale = u.isFoe ? foeDmgScale : 1;

            // Pick target among living active opponents (prefer lethal KO, else highest expected dmg)
            let tgt = null;
            let leth = null;
            if (oppActive.length === 1) {
              if (oppActive[0].hp > 0) {
                tgt = oppActive[0];
                leth = lethalMove(u, tgt, scale);
              }
            } else {
              let bestTgtScore = -1;
              for (let ti = 0; ti < oppActive.length; ti++) {
                const cand = oppActive[ti];
                if (cand.hp <= 0) continue;
                const lmv = lethalMove(u, cand, scale);
                if (lmv) { tgt = cand; leth = lmv; break; }
                const mv = bestMoveSingle(u, cand);
                const eff = mv.typeless ? 1 : typeEff(mv.t, cand.types);
                const dmgEst = eff > 0 ? calcHit(u, cand, mv, mv.p, eff, false, 0.925) * (mv.a / 100) : 0;
                if (dmgEst > bestTgtScore) { bestTgtScore = dmgEst; tgt = cand; }
              }
            }
            if (!tgt) break;

            const skip = preStatus(u);
            if (!skip && u.hp > 0) {
              const stMv = !leth ? pickStatusMove(u, tgt) : null;
              if (stMv && (bestMoveSingle(u, tgt).typeless || rand() < 0.30)) {
                if (rand() * 100 < stMv.chance * resistMult(tgt, stMv.status)) {
                  if (inflict(tgt, stMv.status)) roundActive = true;
                }
              } else {
                if (doHit(u, tgt, leth, scale) > 0) roundActive = true;
              }
            }

            let oppAliveTotal = tgt.hp > 0;
            if (!oppAliveTotal) {
              for (let oi = 0; oi < oppSide.length; oi++) {
                if (oppSide[oi].hp > 0) { oppAliveTotal = true; break; }
              }
            }
            if (oppAliveTotal) postStatus(u);

            if (u.hp <= 0 || tgt.hp <= 0) {
              anyKO = true;
              if (!oppAliveTotal) break;
              if (slots === 1) break;
            }
          }

          if (anyKO) {
            needSync = true;
            calmRounds = 0;
          } else if (!roundActive) {
            calmRounds++;
          } else {
            calmRounds = 0;
          }
        }

        if (!wonFloor) break;
        cleared = f;
      }

      clearedList[r] = cleared;
      sumFloor += cleared;
      sumCandy += candyRareCandies(cleared);
      if (cleared > maxFloor) maxFloor = cleared;
      if (cleared < minFloor) minFloor = cleared;
    }

    const sortedCleared = clearedList.slice().sort((a, b) => a - b);
    const p20Floor = sortedCleared[Math.floor((nRuns - 1) * 0.2)] ?? 0;
    const avgFloorExact = Number((sumFloor / nRuns).toFixed(1));
    const avgCandy = Number((sumCandy / nRuns).toFixed(1));

    return {
      valid: true,
      typeKey: canonType,
      fromFloor,
      avgFloor: avgFloorExact,
      avgFloorExact,
      p20Floor,
      maxFloor,
      minFloor,
      avgCandy,
      runs: nRuns
    };
  }

  const api = {
    LEAGUES,
    ELITE_BASE,
    ELITE_CHROMA_STAT,
    ELITE_ADJ,
    ELITE_CHROMA,
    MEGA_CHAPTER_RAIDS,
    TOWER_SHINY,
    MOVE_POWER_OVERRIDES,
    SIGNATURE_POWER,
    POWER_IF,
    POWER_HP,
    POWER_HP_MEAN,
    WEATHER_DMG,
    UG_LOOT,
    UG_START_BONUS,
    UG_WALL_FROM,
    UG_THEMES,
    UG_THEME_ALIASES,
    UG_ALLOW_DUP_THEMES,
    SINGLE_FORMS,
    TEAM_APART,
    NO_SHINY_IDS,
    canBeShiny,
    isArceusId,
    ugGodGroupKey,
    countArceusR5Forms,
    computeGodStat,
    powerMult,
    aiPowerMult,
    staticPowerMult,
    applyCureOnHit,
    weatherDamageOf,
    nightHere,
    envMult,
    resolveShinyBonus,
    allDexIds,
    combatDexIds,
    isMegaId,
    singleFormOf,
    conflictsTeamApart,
    teamSlotKey,
    isLegalAddition,
    computeStats,
    buildMovePool,
    typeEff,
    calcHit,
    bestMoveSingle,
    monInfo: (id) => TABLES.dex[id],
    getMove: (key) => TABLES.moves[key],
    zoneInfo: (id) => TABLES.zones[id] || null,
    simulateBossSquad,
    scoreMonForBoss,
    optimizeBossSquad,
    simulateLeagueSquad,
    optimizeLeagueSquad,
    simulateCandyTower,
    ugThemePool,
    normalizeUndergroundTheme,
    getUndergroundMatchupSummary,
    summarizeUndergroundSlotRes,
    evaluateActiveUndergroundSlot,
    scoreUndergroundMon,
    ugFight1v1,
    ugExpectedLoot,
    ugExpectedShards,
    simulateUndergroundSquad,
    compareUndergroundStarts,
    predictUndergroundCustomSquad,
    optimizeUndergroundSquad,
    optimizeUndergroundBatch,
    hasUndergroundTheme: (k) => Boolean(TABLES.underground && TABLES.underground.themes && TABLES.underground.themes[k]),
    hasBoss: (id) => Boolean(TABLES.dex[id] && TABLES.zones[id]),
    hasMon: (id) => Boolean(TABLES.dex[id])
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.POKECATCH_SIM_ENGINE = api;
})(typeof window !== "undefined" ? window : globalThis);
