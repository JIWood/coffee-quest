// Game content: areas, heroes, shops and quest text. No logic and no saved data here.
// Map positions are in map.jpg pixels (864 wide, 1152 high). They are approximate on purpose.

const MAP_W = 864, MAP_H = 1152;

const AREAS = {
  nq:   { name: 'Northern Quarter', poly: [[0,0],[500,0],[470,130],[480,230],[560,290],[470,390],[250,400],[0,400]] },
  anc:  { name: 'Ancoats',          poly: [[500,0],[864,0],[864,330],[740,340],[600,440],[470,390],[560,290],[480,230],[470,130]] },
  pic:  { name: 'Piccadilly',       poly: [[600,440],[740,340],[864,330],[864,800],[760,790],[650,680],[620,560],[560,490]] },
  town: { name: 'Town Hall',        poly: [[250,400],[470,390],[600,440],[560,490],[620,560],[650,680],[760,790],[640,775],[480,790],[400,790],[310,740],[230,620],[210,500]] },
  spin: { name: 'Spinningfields',   poly: [[0,400],[250,400],[210,500],[230,620],[310,740],[400,790],[250,850],[0,900]] },
  cas:  { name: 'Castlefield',      poly: [[0,900],[250,850],[400,790],[330,900],[310,1000],[400,1152],[0,1152]] },
  oxf:  { name: 'Oxford Road',      poly: [[400,790],[480,790],[640,775],[760,790],[864,800],[864,1152],[400,1152],[310,1000],[330,900]] }
};

const HEROES = {
  paladin: { title: 'Flat White Paladin', order: [
    '{n} raises the {o} like a holy relic. A pigeon weeps.',
    '{n} swears an oath over the {o}. Nobody asked for the oath.'] },
  rogue: { title: 'Espresso Rogue', order: [
    '{n} drinks the {o} in the shadows. The shadows ask for a sip.',
    '{n} pays for the {o}. This is out of character.'] },
  mage: { title: 'Mocha Mage', order: [
    '{n} studies the {o} and sees the future. It contains another {o}.',
    '{n} casts a spell on the {o}. It stays hot. That was the whole spell.'] },
  ranger: { title: 'Cold Brew Ranger', order: [
    '{n} tracked the {o} for three days. It was on the menu.',
    '{n} listens to the {o}. It says nothing. It is a drink.'] },
  bard: { title: 'Cappuccino Bard', order: [
    '{n} sings a ballad about the {o}. It has eleven verses. The party endures.',
    '{n} names the {o} and then mourns it when it is gone.'] },
  druid: { title: 'Matcha Druid', order: [
    '{n} thanks the plant that died for the {o}. The plant does not reply.',
    '{n} blesses the {o}. Moss appears on a nearby chair.'] }
};

const TYPES = {
  cosy:    { name: 'Cosy',          note: 'Warm, soft and hard to leave' },
  work:    { name: 'Work-friendly', note: 'Plugs, tables and quiet despair' },
  fancy:   { name: 'Fancy',         note: 'The cups have better lives than you' },
  chaotic: { name: 'Chaotic',       note: 'Loud, busy and somehow great' },
  gem:     { name: 'Hidden gem',    note: 'Tell nobody. Tell everybody.' }
};

// id, name, area, x, y, quest kind, quest title, quest story, optional tip
const SHOPS = [
['freds','Fred\u2019s','nq',285,95,'mystery','Who Is Fred?','Seven people in this district claim to be Fred. Six of them vanished after they were asked for proof. The last one is polite, and he is smiling too much. Sit down, order something, and watch the door.'],
['siop-shop','Siop Shop','nq',390,90,'relic','The Ring of Dough','A sacred ring was stolen from the abbey. It is round, golden and dusted with sugar. The monks insist that it is a holy object. The monks also have jam on their robes.'],
['allpress','Allpress','nq',150,110,'monster','The Thing in the Roastery Smoke','Something large walks inside the smoke at night. It has eaten two watchmen and a bicycle. Locals say that it only wants the beans. The bicycle was a misunderstanding.'],
['mouro','Mouro Coffee','nq',335,178,'rescue','The Lost Apprentice','The apprentice went to find oat milk nine days ago. His mother has asked for his safe return. His master has asked for the oat milk.'],
['jbf-tib','Just Between Friends (Tib St)','nq',425,175,'mystery','A Secret Between Friends','Two friends shared a secret. One of them is now a statue. The other says that this is unrelated. Go to the quiet table and ask no questions with the word "chisel" in them.'],
['fig-sparrow','Fig + Sparrow','nq',210,200,'curse','The Sparrow Who Knew','A sparrow has begun to announce the date of each person\u2019s death. It has been right four times. It is also very rude about shoes. Find somewhere pleasant to sit before it notices you.'],
['fort-nq','FORT NQ','nq',345,265,'bandits','The Siege of Sevendale','The fort has held for weeks. Inside there is warmth and good coffee. Outside there are bandits, rain and a man who wants to discuss his podcast. Reach the gate. Do not make eye contact.'],
['unitom','UNITOM','nq',430,262,'relic','The Book That Reads You','A beautiful book has appeared on the shelf. Everyone who opens it finds a chapter about themselves. The reviews are poor. Recover it before it reaches the second edition.'],
['nomad','Nomad Coffee','nq',258,300,'rescue','The Nomad\u2019s Last Camel','An old nomad lost his camel on Lever Street. He describes it as grey, sad and full of passengers. It may have been a bus. Nobody has the heart to tell him. Buy him a coffee.'],
['ezra-gil','Ezra & Gil','nq',490,325,'mystery','The Trial of Ezra and Gil','One of them did it. The other one saw it. The body has asked that we stop arguing and get breakfast. A wise body. Hold the trial at a good table.'],
['idle-hands','Idle Hands','nq',410,352,'curse','The Devil\u2019s Workshop','Idle hands are the Devil\u2019s workshop, and the Devil has signed a lease nearby. He is a fair landlord, which has worried everyone. Keep your hands busy. Hold a cup.'],

['social-refuge','Social Refuge','anc',525,105,'rescue','Shelter for the Damned','The party has fought all night and lost most of its dignity. A refuge is near. It asks for no gold at the door and no explanation for the blood. Order something and look normal.'],
['off-the-press','Off the Press','anc',615,110,'mystery','Tomorrow\u2019s Obituary','The newspaper has printed your names in the obituary page. The cause of death is listed as "mild". You have until noon to prove the editor wrong. He has never been wrong.'],
['jbf-beehive','Just Between Friends (Beehive Mill)','anc',695,95,'monster','The Queen of the Beehive','The mill is humming again. The bees have elected a queen, a council and a tax office. They want tribute. They will accept cake. They know what you did to the wasp.'],
['artista-perfetto','Artista Perfetto','anc',795,98,'curse','The Perfect Artist','A painter sold his soul to become perfect. Now he cannot finish a drink, because he keeps painting it. Forty portraits of one cup hang in his home. In the last one, the cup is screaming.'],
['gran-ts','Gran T\u2019s Coffee House','anc',548,190,'bandits','Gran Takes No Prisoners','The bandits came to rob an old lady. She sat them down and asked about their mothers. Three have retired and one is crying. Go and help. It is not clear whom.'],
['familiar-faces','Familiar Faces','anc',632,200,'mystery','The Face Collector','People have begun to see their own face on strangers. The strangers wear it better. Find the collector, and bring somebody who remembers what you look like.'],
['ancoats-coffee','Ancoats Coffee Co.','anc',717,188,'monster','The Spinner in the Mill','The looms stopped a century ago. One still runs at night, and it does not use cotton. The party has been offered new jackets. Refuse politely. Ask for a flat white instead.'],
['pollen-anc','Pollen (New Union St)','anc',808,195,'relic','The Immortal Starter','The bakers guard a sourdough starter that is four hundred years old. It has outlived nine kings. Last night it spoke. It wants a seat by the water and a little respect.'],
['90-delice','90 Delice','anc',790,285,'rescue','Ninety Delights, Eighty-Nine Found','A merchant hired ninety tasters. Eighty-nine came home happy. The last one sent a letter that says only "one more". Find him. Bring looser trousers.'],
['coffee-rules','Coffee Rules','anc',655,290,'curse','The Rules Are the Rules','Rule one: drink the coffee. Rule two: do not ask about rule three. The last party asked about rule three. Their cups are still warm. Nobody has moved the chairs.'],

['coffee-lab','Coffee Lab','pic',665,455,'monster','It Was Alive Until Tuesday','A scientist mixed lightning, ambition and a double shot. The result stood up, apologised and left. It is somewhere near the trams. It only wants to be understood, and possibly a cookie.'],
['second-city','Second City Coffee','pic',765,455,'bandits','The Gang of the Second City','The gang controls every road out of the station. They charge one gold to arrive and two gold to leave. Most victims have simply moved here. Find a safe table and plan the uprising.'],
['white-label','White Label','pic',820,575,'mystery','The Man With No Label','A man was found with no name, no memory and a blank white label on his coat. He seems happy. Everyone who reads the label forgets why they came. Write it on your hand: coffee.'],
['kickback','Kickback Coffee','pic',690,610,'bandits','The Kickback','The guards take a small payment to ignore the bandits. The bandits take a small payment to ignore the guards. Nobody has committed a crime in months. Somebody has to restore order, but after coffee.'],
['pollen-kampus','Pollen (Aytoun St)','pic',745,725,'rescue','The Croissant Bearer','A courier set out at dawn with one perfect croissant. Only crumbs were found, and they lead in a circle. The courier is alive. His honour is not. Follow the crumbs.'],

['pkb','Pot Kettle Black','town',290,462,'curse','The Argument of Pot and Kettle','The pot insulted the kettle, and the kettle returned the insult. Nine villages have taken sides. Four no longer exist. Enter the arcade, sit between them, and agree with both.'],
['michaels','Michaels Coffee House','town',378,458,'mystery','Curtain Call for a Dead Man','An actor died on stage last night. The audience loved it. Tonight he is due to do it again, and he looks tired. Wait in the arcade and ask him who writes the script.'],
['np-marble','Northern Pour (Marble St)','town',470,462,'relic','The Marble Heart','A queen was turned to marble and asked for only one thing: a decent brew. Her statue has started to frown at tourists. Honour her wish before she starts to walk.','It is usually closed at weekends. Check first.'],
['brewch','Brewch','town',255,548,'monster','The Brew Witch','A witch runs the best cauldron in the city. She has turned only six people into frogs, and two of them asked. Be polite. Praise the foam. Do not say "just a normal coffee".'],
['92-jd','92 Degrees (John Dalton St)','town',338,553,'curse','Two Degrees Too Cold','A wizard promised to heat the whole city to ninety-two degrees. He forgot to say which ninety-two degrees. Half the city froze and the rest asked for iced drinks. Find the warm half.'],
['np-king','Northern Pour (King St)','town',425,552,'bandits','The Taxman of King Street','The King has sent a tax collector with an axe and a receipt book. He accepts coins, grain and fingers. He gives correct change. Hide somewhere respectable until he goes to lunch.','It is usually closed at weekends. Check first.'],
['bold-cross','Bold Street (Cross St)','town',520,548,'bandits','Cross Words on Cross Street','Two gangs agreed to settle it with words. It has lasted nine days. Six men have been deeply hurt, and one has started a poem. Claim the good table before the second verse.'],
['haunt','Haunt','town',392,668,'monster','A Very Reasonable Ghost','The ghost has haunted this square for two hundred years. He has asked for weekends off and a chair. His demands are fair, and his scream is excellent. Join him for a drink.'],
['atrium','Atrium Coffee','town',548,660,'relic','The Crown Under the Square','A crown is buried beneath St Peter\u2019s Square. Every king who wore it died, although one was ninety-four. The tram drivers know where it is. They will not stop for you.','It is usually closed at weekends. Check first.'],

['department','Department Coffee','spin',62,575,'curse','The Department of Lost Souls','Your soul has been processed. Please allow ten working days. If you would like to complain, the last complainer is in the waiting room. He has become part of the chair. Get a coffee first.'],
['factory','Factory Coffee','spin',165,468,'rescue','The Night Shift Never Ended','The bell rang in 1871, and one worker did not hear it. He is still going. He has missed about fifty thousand lunch breaks. Find him, sit him down, and say that he can stop.'],
['bold-spin','Bold Street (Spinningfields)','spin',158,585,'bandits','Robbers in Good Suits','The bandits here wear suits and take your gold with a handshake. One left a business card in the victim. Blend in, order something short, and say "circle back" if anybody speaks.'],
['92-quay','92 Degrees (Quay St)','spin',72,690,'monster','The Beast of the Quay','Something crawls from the river at night and leaves wet footprints to the office towers. It has a desk now. Its reviews are strong. Question it gently during its coffee break.'],
['federal-deansgate','Federal (Deansgate)','spin',210,695,'mystery','Agent Down Under','A federal agent came from the far side of the world to solve a murder. He ordered brunch and has not moved for a week. The murderer has joined him. They seem close. Investigate.'],

['fort-deansgate','Fort Coffee (Deansgate)','cas',285,905,'bandits','The Smaller Fort','They took the large fort. They took the east wall. They did not take this one, because the queue was polite and they did not want to push in. Hold the line. It moves quickly.'],
['duke-street','Duke Street Coffee','cas',118,955,'curse','The Duke\u2019s Thirteenth Funeral','The Duke has been buried twelve times. He keeps coming back for his hat. The family is tired, and the sandwiches are running out. Take the hat somewhere warm and let him follow.'],
['slow-goin','Slow Goin\u2019 Coffee','cas',205,1050,'bandits','Camp at the Canal','Bandits have taken the towpath. They demand gold, or a sincere compliment. So far, the city has lost forty gold. Walk slowly. They respect that.'],
['mancoco','ManCoCo','cas',300,1085,'monster','What Lives Under the Arches','A troll has lived under the railway arches since the first train. He charges no toll. He only wants someone to ask about his day. It was bad. It involves a goat.'],

['ditto','Ditto Coffee','oxf',445,890,'mystery','Ditto, Ditto','The party arrived and found the party already there. They have the same faces, the same swords and your table. One group must be false. They ordered first, which looks bad for you.'],
['java-bar','Java Bar Espresso','oxf',555,905,'rescue','The 08:14 to the Underworld','A passenger boarded the wrong train and is now somewhere beneath the earth. There is a replacement bus. It is worse. Wait near the platform with something strong and listen for knocking.'],
['locke','Locke Coffee Club','oxf',690,905,'relic','The Key to Every Lock','A thief made a key that opens every door in the city. He used it once, on a cupboard, and has not spoken since. The key is here. So is the cupboard. Leave one of them alone.'],
['federal-circle','Federal (Circle Square)','oxf',480,1035,'monster','The Thing in the Square Circle','Mathematicians summoned a square circle, and it was angry about it. It has eaten a compass and two professors. Students report that lectures are now shorter. Confront it after brunch.'],
['half-dozen','Half Dozen Other','oxf',610,1025,'mystery','Six of One','Six adventurers entered. Half a dozen others came out. They say that this is the same thing, but one of them has two shadows. Count your party on the way in. Count again with cake.']
];

const KINDS = { mystery: 'Mystery', bandits: 'Bandits', monster: 'Monster', rescue: 'Rescue', relic: 'Lost relic', curse: 'Curse' };

// For shops that you add. {s} is the shop name.
const NEW_QUESTS = [
['rescue','The Missing Cartographer','No map showed {s} until today. The mapmaker drew it, smiled and walked into the fog. His pen is still warm. Go and see what was worth it.'],
['mystery','The Door That Was Not There','Yesterday this was a wall. Today it is {s}. The neighbours say that it has always been here. The neighbours were also a wall yesterday.'],
['bandits','Toll on the New Road','A new road leads to {s}, and bandits have already found it. They ask for a password. The password is "please". Nobody has guessed it, and morale is low.'],
['monster','It Followed Us','Something has followed the party since the last tavern. It is large, quiet and a little shy. It stops when you stop. Go to {s} and leave an empty chair.'],
['relic','The Spoon of Saint Nobody','The least important saint in history left one holy spoon. It performs very small miracles. It was last seen near {s}, where a drink was stirred without hands.'],
['curse','The Widow\u2019s Teaspoon','Three owners of this teaspoon have died. The fourth says that he feels fine, but he says it from inside the wall. Bring the spoon to {s}, a place of warmth.'],
['mystery','The Unpaid Bill','A dead man has sent the party an invoice. It is itemised and quite fair. He will discuss it at {s}. He asks that you come before he gets worse.'],
['rescue','The Bard Who Would Not Stop','A bard has been singing for six days. His band left. His lute left. His friends ask you to take him to {s} and put something in his mouth.'],
['monster','The Goose','It is just a goose. Eleven knights are dead. Go past the goose and reach {s}. Do not run. It likes it when you run.'],
['bandits','The Honest Thieves','The thieves leave a receipt and a feedback form. Their score is excellent. They were last seen near {s}, where they paid and left a tip. Something is wrong.']
];

const CHAIN_QUESTS = [
['The Siren Calls','The party was tired. It was raining. The fortress of {s} was open, and it had toilets. Nobody will speak of this at the tavern.'],
['The Same Cup Forever','There are nine hundred halls of The Franchise, and each one is the same hall. You enter {s} and leave from another city. Your loyalty card is stamped in red. It may be ink.'],
['A Pact With The Franchise','The dark lord offers free wireless and a seat near a plug. In return, he asks for your email address. Strong heroes have wept at less. Enter {s} and forgive yourself.'],
['They Know Your Name','The servant of The Franchise asks for your name, and then writes a different one. That is who you are now. Your mother will adapt. Step forward, traveller, to {s}.'],
['Only This Once','You have said this before. The fortress gate at {s} opens before you touch it. It has your usual ready. You have never told anyone your usual.']
];

const RETURN_QUESTS = [
['Back So Soon','The party returns to {s}. The locals nod. One of them has kept your chair. He has kept it very well, and he would like to be let out of it.'],
['The Sequel Nobody Asked For','The evil at {s} was defeated. It has come back with a bigger hat. The party sighs, sits down and asks for the same again.'],
['Unfinished Business','You left something at {s}. It was either an umbrella or a blood debt. Go and find out which. Take a coat, in case it is the debt.']
];

// Clues: low (under 2.5), mid (2.5 to 3.9), high (4 and above).
const CLUES = {
  vibe: {
    title: 'Read the room', ask: 'How is the vibe?',
    low:  ['The candles go out one by one. Even the ghost says that he is only waiting for a taxi.','A cold wind moves through the party. It asks if anyone is using this chair.'],
    mid:  ['The room is calm. A stranger in the corner nods slowly. He may be asleep. He may be worse.','Nothing attacks. Nobody sings. The party makes a note: "fine, suspiciously".'],
    high: ['The room glows. A regular leans in and points to the cellar door. "Not that one," he says. "The other one."','The party feels safe for the first time in years. This is usually when somebody dies, but not today.'] },
  seating: {
    title: 'Secure the high ground', ask: 'How is the seating?',
    low:  ['The party stands in formation around one stool. It is not a strong formation.','A knee is lost under the table. The party agrees to remember the knee.'],
    mid:  ['You hold a table with a clear view of the door. One leg is short. The table\u2019s, this time.','The chairs accept you. They do not love you. Few do.'],
    high: ['You take the best table in the realm. The previous owners left quickly, and their drinks are still spinning.','The chair is so good that two enemies ask to surrender in it.'] },
  food: {
    title: 'Eat the evidence', ask: 'How is the food?',
    low:  ['The evidence has been eaten. It did not help the case, or the party.','The party chews in silence. It is the respectful kind, as at a funeral.'],
    mid:  ['The crumbs form an arrow. It points to the counter. The crumbs know what they want.','A solid meal. The condemned would accept it with only minor comments.'],
    high: ['The first bite reveals the truth. The second bite makes you forget it. The third is worth it.','A tear falls. An old enemy offers peace in exchange for half. He is refused.'],
    none: ['The party eats nothing and stays alert. One hero\u2019s stomach gives away your position.'] },
  coffee: {
    title: 'The final action', ask: 'How is the coffee?',
    low: [], mid: [], high: [] }
};

const ENDINGS = {
  mystery: {
    high: 'One sip and everything is clear. It was the butler. There was no butler in this story, which is how he nearly got away with it.',
    mid:  'You solve half of the mystery. The other half thanks you, puts on a hat and leaves by the window.',
    low:  'The case stays open. The party names a suspect at random. He confesses, out of pity.' },
  bandits: {
    high: 'The coffee hits like a cavalry charge. The bandits surrender, apologise and ask which beans those were.',
    mid:  'You agree to a truce. The bandits keep the road on weekdays. It is not justice, but it is a timetable.',
    low:  'The bandits escape. The party agrees never to speak of this brew. The bandits tell everyone.' },
  monster: {
    high: 'You drink, you rise and the monster kneels. It did not want blood. It wanted to be included.',
    mid:  'The monster retreats to think about its choices. You do the same. Nobody feels better.',
    low:  'The monster tastes your coffee and puts a claw on your shoulder. It has never pitied anyone before.' },
  rescue: {
    high: 'The lost soul smells the coffee and walks out of the dark. He has no memory of it and an excellent tan.',
    mid:  'You rescue somebody. It is not the right person, but he is very pleased.',
    low:  'The lost soul takes one sip and asks to be put back.' },
  relic: {
    high: 'The relic shines beside the cup, and then dims. It knows when it has been beaten.',
    mid:  'You recover the relic. A piece is missing. You all look at the bard. You all look away.',
    low:  'The relic cracks. Experts blame its age. The party knows what it drank.' },
  curse: {
    high: 'The curse lifts. The man in the wall asks for the same again, and a door.',
    mid:  'The curse is now only on Tuesdays. The party calls this a win and checks the date.',
    low:  'The curse remains. In fairness, it says that it has seen worse than this brew.' },
  chain: {
    high: 'It was good. This is how they get you.',
    mid:  'It tasted exactly like the last one, and the one before. Somewhere, a dark lord ticks a box.',
    low:  'The Franchise takes your gold and spells your name wrong. You answer to it now.' }
};

/* ---------- XP rewards ---------- */
const XP_PER_LEVEL = 200;
// A new rank starts at each of these levels.
const RANKS = [
  [1,  'Thirsty Nobodies'],
  [2,  'Apprentices of the Bean'],
  [4,  'Sworn Sippers'],
  [7,  'Knights of the Second Cup'],
  [10, 'The Dreaded Regulars'],
  [14, 'Lords of the Long Black'],
  [18, 'The Undying Caffeinated'],
  [23, 'Saints of the Last Drop'],
  [28, 'Gods Who Cannot Sleep']
];
// One boon for each new level, from level 2. The party uses them in real life. After the last one, the list repeats.
const BOONS = [
  ['The Royal Finger', 'One hero points at the map and chooses the next shop. Nobody may complain, not even the dead.'],
  ['The Throne', 'One hero takes the best seat at the next shop. The others may look at it.'],
  ['The Oath of Silence', 'The party may not talk about work at the next shop. The first to fail buys the biscuits.'],
  ['The Poisoned Chalice', 'One hero chooses an order for another hero. It must be a real drink. Allergies outrank this boon. Revenge is allowed later.'],
  ['The Tribute', 'The party buys one cake and divides it fairly. History suggests that this will go badly.'],
  ['The New Name', 'One hero renames another hero in the app until the next quest.'],
  ['The Scribe', 'One hero writes everybody\u2019s reviews at the next shop. The truth is optional.'],
  ['The Wild Order', 'Each hero must order something that they have never had before. Goodbyes are brief.'],
  ['The Portrait', 'The next photo must look like a serious oil painting. Nobody smiles. Somebody holds a spoon.'],
  ['The Champion', 'One hero does not queue at the next shop. The others fight for that hero\u2019s coffee, in line.'],
  ['The Second Breakfast', 'The party visits two shops on the next trip. The second one is for honour.'],
  ['The Mirror', 'Two heroes swap orders at the next shop. Allergies outrank this boon too. Each says one kind thing.'],
  ['The Map Burner', 'The party must accept the next random quest, wherever it is.'],
  ['The Bard\u2019s Debt', 'One hero describes the next coffee as if it has just died. The party rates the eulogy.'],
  ['The Blind Oracle', 'One hero tastes with closed eyes and guesses the order. The party keeps a straight face.'],
  ['The Long Rest', 'The party stays one full hour at the next shop, with no phones after the log.'],
  ['The Borrowed Crown', 'One hero is royalty at the next shop. The title is used in every sentence.'],
  ['The Accountant', 'One hero pays for one other hero. The fates decide, which means a coin.'],
  ['The Pilgrimage', 'The party returns to its highest-rated shop. Offerings are made, mostly in cash.'],
  ['The Forbidden Topic', 'The party bans one word at the next shop. Each slip costs one sip.'],
  ['The Historian', 'One hero invents a history for the next shop. It must contain a duel.'],
  ['The Peace Treaty', 'The harshest and the kindest raters must defend each other\u2019s scores out loud. Nobody cries.'],
  ['The Last Supper', 'The party eats a proper meal together. Nobody is betrayed, as far as we know.'],
  ['The Guest', 'The party may invite one new person on the next quest. Warn them about the bard.']
];

/* ---------- Area recap ---------- */
const RECAPS = {
  nq:   ['The Ballad of the Northern Quarter', 'The murals remember what you did here. One of them has started to sell prints.'],
  anc:  ['The Ancoats Chronicles', 'The mills are quiet again. The last loom has asked for a reference.'],
  pic:  ['Departures From Piccadilly', 'You arrived as strangers. You leave as strangers with a shared tab.'],
  town: ['The Town Hall Record', 'The clock struck thirteen in your honour. It has been reported as a fault.'],
  spin: ['Minutes of the Spinningfields Campaign', 'All actions are closed. All souls are still pending.'],
  cas:  ['The Fall and Rise of Castlefield', 'The Romans left. You stayed, mostly for the seating.'],
  oxf:  ['The Oxford Road Dissertation', 'You studied hard and learned nothing. The university has asked you to stop telling people.']
};

/* ---------- Costumes ---------- */
// One set for each completed area. The pictures are img/<area>/<hero>.png. Add an area here when its six pictures exist.
const COSTUMES = {
  nq: { name: 'Street Art Rebels', line: 'The paint never dries. Neither does the legal case.',
    about: 'Graffiti, punk and rooftop rebellion, mixed with medieval armour. The colours are loud, the paint is wet, and everybody has an alibi. Inspired by the murals and back streets of the Northern Quarter.' },
  anc: { name: 'The Night Shift', line: 'They clocked in a century ago. Nobody has approved the overtime.',
    about: 'Victorian factory workers, ghosts and machines that should have been switched off. Expect brass, soot, cotton and a strong smell of oil. Inspired by the old cotton mills of Ancoats.' },
  pic: { name: 'The Last Service', line: 'This train terminates here. So did most of the passengers.',
    about: 'The crew, passengers and baggage of a steam train to the underworld. Part golden age of rail, part ghost story, and fully delayed. Inspired by Piccadilly station and everyone who has ever waited there.' },
  town: { name: 'The Cursed Court', line: 'Long live the king. He has asked us to stop saying that.',
    about: 'A royal court where the crown is cursed and the wardrobe budget is not. Gold, velvet, thorns and terrible secrets, worn with perfect posture. Inspired by the Gothic towers of the Town Hall.' },
  spin: { name: 'The Board of the Damned', line: 'Your soul is important to us. Please stay on the line.',
    about: 'Sharp suits for people with no souls, or with several. Corporate fashion meets dark magic, and both of them want a meeting. Inspired by the glass offices of Spinningfields.' },
  cas: { name: 'The Legion That Stayed', line: 'Rome fell. Nobody sent them the message.',
    about: 'An undead Roman legion that never got the order to go home. Cracked marble, old bronze and moss, held together by discipline. Inspired by the Roman fort of Castlefield.' },
  oxf: { name: 'The Failed Experiments', line: 'The ethics committee has asked to see you. So has the slime.',
    about: 'What is left of the students and professors after every experiment went wrong. Slime, ice, lightning and spare parts, with full marks for effort. Inspired by the universities of Oxford Road.' }
};

/* ---------- Boss battles ---------- */
// Each completed area has one villain. Set art to true when img/villains/<area>.png exists.
// {n} is the hero, {s} is the shop that the hero chose, {w} is the winning shop.
const BATTLE_XP = 200;
const VILLAINS = {
  nq:   { name: 'The Landlord', art: false,
    intro: 'He rises from a basement flat that he lists as a garden apartment. He has kept every deposit since 1683. He can only enter if he gives 24 hours\u2019 notice. He did not give notice.',
    defeat: 'The sunlight of {w} falls on him. He turns to dust, and then charges you for the cleaning.' },
  anc:  { name: 'The Foreman', art: false,
    intro: 'The bell rings. The temperature drops. He says that you are late, and that you have been late since 1871. He is made of instant coffee and disappointment.',
    defeat: 'You show him {w}. He sits down for the first time in a century. He asks if this is what a break is.' },
  pic:  { name: 'The Delay', art: false,
    intro: 'She was due at 08:14. It is now much later than that. She apologises for any inconvenience, and you can tell that she does not mean it.',
    defeat: 'You say the name of {w}, and she finally departs. She is replaced by a bus.' },
  town: { name: 'Lord Mayor Mould', art: false,
    intro: 'He has held office since somebody left him on a windowsill in 1974. He has survived nine elections and a dishwasher. He would like to say a few words. He has brought forty pages.',
    defeat: 'The people choose {w}. He demands a recount. The recount is also {w}, but louder.' },
  spin: { name: 'The Consultant', art: false,
    intro: 'He offers you a handshake. You lose a finger and gain a monthly retainer. He has prepared a short presentation about your weaknesses. It has an appendix.',
    defeat: 'You invoice him for your time at {w}. He screams, folds into his own briefcase and circles back to hell.' },
  cas:  { name: 'The Last Centurion', art: false,
    intro: 'He was told to guard this fort until he was relieved. That was 1,900 years ago. He is not evil. He is just very, very thorough.',
    defeat: 'You tell him that he is relieved. He weeps burnt coffee. He asks the way to {w}, and if it takes denarii.' },
  oxf:  { name: 'The Dean', art: false,
    intro: 'He has not slept since 1998. He can hear colours, and they are behind on their coursework. He says that the experiment is perfectly safe. The experiment says otherwise.',
    defeat: 'One real coffee from {w}, and his eyes close. Campus is silent. Somebody gently takes the saw.' }
};
const ATTACKS = {
  paladin: ['{n} swings with the strength of {s}. It hits. {n} apologises out of habit.', '{n} recites the full menu of {s}. The villain cannot bear the holiness.'],
  rogue:   ['{n} stabs from behind in the name of {s}, then from the front, for balance.', '{n} steals the villain\u2019s wallet and spends it all at {s}.'],
  mage:    ['{n} summons the spirit of {s}. It is hot, and it has opinions.', '{n} casts a fireball shaped like {s}. The planning office has questions.'],
  ranger:  ['{n} fires one perfect arrow with a loyalty card from {s}. It is fully stamped.', '{n} releases a hungry pigeon that was trained at {s}.'],
  bard:    ['{n} sings about {s}. The villain bleeds from the ears. So do you.', '{n} plays a solo for {s}. It lasts nine minutes. Time itself takes damage.'],
  druid:   ['{n} asks the roots below {s} for help. The roots were waiting for this.', '{n} turns the villain\u2019s shoes to moss and praises {s}.']
};

/* ---------- Outfit taglines ---------- */
// [outfit name, tagline] for each hero in each costume set.
const LOOKS = {
  nq: {
    paladin: ['The Roadworks Crusader', 'Holy armour, stolen cones and one very long paint roller.'],
    rogue:   ['The Midnight Tagger', 'Hip-hop street art. Fast feet, full cans, no fingerprints.'],
    mage:    ['The Dripping Prophet', 'Spray paint sorcery under a street lamp that should be off.'],
    ranger:  ['The Rooftop Pigeon', 'Urban climber meets city bird. Both steal chips.'],
    bard:    ['The Last Punk', 'Seventies punk. The leopard print was not asked.'],
    druid:   ['The Trolley Gardener', 'Guerrilla gardening, one pound deposit not returned.'] },
  anc: {
    paladin: ['The Walking Boiler', 'Victorian steam engineering with unresolved pressure.'],
    rogue:   ['The Cotton Mummy', 'Ancient Egypt, woven in Ancoats. Mind the fingers.'],
    mage:    ['The Lady of the Mill', 'Gothic ghost story. She haunts in a full hoop skirt.'],
    ranger:  ['The Spider Loom', 'Half hunter, half weaving machine, too many elbows.'],
    bard:    ['The Undead Mill Owner', 'Victorian industrialist. Died rich and brought his organ.'],
    druid:   ['The Moth Who Ate the Stock', 'Folk spirit with huge wings and a cotton problem.'] },
  pic: {
    paladin: ['The Iron Express', 'Knight meets steam locomotive. Neither one can stop quickly.'],
    rogue:   ['The Phantom Inspector', 'Gothic ticket inspector. Your ticket was valid on another day.'],
    mage:    ['The Stationmaster Below', 'Grand railway uniform for the underworld line.'],
    ranger:  ['The Great Brew Robber', 'Wild West train robber. He only took the beans.'],
    bard:    ['The Ghost of the Dining Car', 'Twenties jazz singer. Still waiting for her applause, and dessert.'],
    druid:   ['The Lost Luggage', 'Forgotten suitcases that grew teeth and moss.'] },
  town: {
    paladin: ['The King\u2019s Champion', 'Royal parade armour. The lions are mostly decorative.'],
    rogue:   ['The Killer Joke', 'Court jester turned assassin. The punchline is sharp.'],
    mage:    ['The Royal Fortune Teller', 'Velvet, moons and bad news for the monarchy.'],
    ranger:  ['The Winter Huntsman', 'Frozen royal hunt. The falcon is better qualified.'],
    bard:    ['The Peacock of the Court', 'Tudor show-off in pink tights and no shame.'],
    druid:   ['The Queen of Thorns', 'Haunted rose garden with very personal hedges.'] },
  spin: {
    paladin: ['The Enforcer From HR', 'Knight meets filing cabinet. He would like a quick word.'],
    rogue:   ['The Hostile Takeover', 'Pinstripe gangster with deadly pens and a tight deadline.'],
    mage:    ['The Chief Necromancer', 'Vampire executive. Every contract is for eternity.'],
    ranger:  ['The Headhunter', 'Corporate recruiter who took the job title literally.'],
    bard:    ['The Demon of Sales', 'Devil at the crossroads, now with a monthly target.'],
    druid:   ['The Office Plant', 'Nobody watered it. Now it runs the department.'] },
  cas: {
    paladin: ['The Living Statue', 'Roman marble, some ivy and a pigeon with tenure.'],
    rogue:   ['The Bone Gladiator', 'Arena fighter who lost in 112 AD and kept going.'],
    mage:    ['The Undead Emperor', 'Burgundy toga, golden laurels and one cruel thumb.'],
    ranger:  ['The Wolf Scout', 'Roman frontier scout. The wolf disagrees with the arrangement.'],
    bard:    ['The Parade Centurion', 'Full ceremonial Rome. The horn is louder than the war.'],
    druid:   ['The Broken Fountain', 'Roman bathhouse spirit. The fish has the best view.'] },
  oxf: {
    paladin: ['The Spin Cycle', 'Homemade robot with a washing machine heart and odd socks.'],
    rogue:   ['The Biohazard', 'Hazmat thief. The brain is borrowed, technically.'],
    mage:    ['The Professor of Forbidden Studies', 'Deep sea horror with a teaching qualification.'],
    ranger:  ['The Cold Case', 'Escaped cryogenics test. Please keep him below zero.'],
    bard:    ['The Lightning Conductor', 'Mad science meets eighties synth. The voltage is part of the act.'],
    druid:   ['The Group Project', 'Slime that ate the biologist and took the credit.'] }
};
