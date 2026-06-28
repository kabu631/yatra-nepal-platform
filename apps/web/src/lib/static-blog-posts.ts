export interface StaticPost {
  slug: string;
  title: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  emoji: string;
  color: string;
  summary: string;
  content: string; // HTML
}

export const STATIC_POSTS: StaticPost[] = [
  {
    slug: 'newari-heritage-culture',
    title: 'Newari Heritage & The Living Goddess: A Deep Dive into Kathmandu Culture',
    category: 'Cultural',
    author: 'Karma Sherpa',
    date: 'June 22, 2026',
    readTime: '8 min read',
    emoji: '🕌',
    color: 'from-amber-600 to-amber-800',
    summary: 'Explore the spectacular medieval architecture of Kathmandu Durbar Square and the fascinating history behind Kumari, the living goddess.',
    content: `
<p>Kathmandu is one of the few cities on earth where you can step out of a coffee shop and immediately find yourself face-to-face with a medieval palace, a Buddhist stupa draped in prayer flags, or a carved wooden window dating back to the 15th century. At the heart of this living museum is the Newari people and their extraordinary cultural legacy.</p>

<h2>Who Are the Newars?</h2>
<p>The Newars are the indigenous inhabitants of the Kathmandu Valley and the creators of its distinctive civilisation. Their language, Newari (Nepal Bhasa), is part of the Sino-Tibetan family and bears no resemblance to Nepali. Their art, architecture, festivals, and cuisine are a world apart — and utterly captivating.</p>
<p>Walk through the lanes of Bhaktapur or Patan and you will notice intricate wood carvings on every strut, erotic temple sculptures meant to teach (or shock), gilded rooftops catching the afternoon sun, and courtyards where neighbourhood committees still gather for festivals exactly as they did five centuries ago.</p>

<h2>Kathmandu Durbar Square</h2>
<p>The centrepiece of old Kathmandu is Hanuman Dhoka Durbar Square — a UNESCO World Heritage Site where the Malla and later Shah kings were crowned and held court. The square is an open-air museum of pagoda temples, stone statues of deities and kings, and the iconic Kasthamandap — a pavilion reportedly built from the timber of a single tree and the structure that gave Kathmandu its name.</p>
<p>Take your time here. Hire a licensed Newar guide who can decode the iconography: the tantric symbols carved into temple struts, the difference between a Shiva lingam and a Vishnu pedestal, and why certain temples are off-limits to non-Hindus. The square is best visited at dawn when devotees bring flowers and rice offerings, and the light is soft gold.</p>

<h2>Kumari: The Living Goddess</h2>
<p>In the south-east corner of Hanuman Dhoka sits the Kumari Ghar — the palace of the Living Goddess. Kumari is a pre-pubescent girl believed to be the living manifestation of the Hindu goddess Taleju. She is selected from the Shakya (goldsmith) caste of Newars through a rigorous process that evaluates physical attributes, temperament, and horoscope compatibility.</p>
<p>Once selected, Kumari lives in the palace and is carried on a palanquin for public appearances. Even the President of Nepal bows before her during the festival of Indra Jatra. When she reaches puberty, she returns to normal life — a curious, often difficult transition — and a new Kumari is chosen.</p>
<p>Visitors are allowed into the Kumari Ghar's courtyard. On auspicious days, Kumari appears briefly at a carved wooden window to bless the faithful. Photography of Kumari is strictly forbidden; be respectful, remove your shoes, and do not point your feet toward the main shrine.</p>

<h2>Bhaktapur: The City of Devotees</h2>
<p>Just 13 km east of Kathmandu, Bhaktapur is arguably the best-preserved medieval town in South Asia. Its 55-Window Palace, Nyatapola Temple (the tallest pagoda in Nepal), and potters' square feel genuinely untouched by the 21st century. Bhaktapur charges a modest entry fee that goes directly to preservation — money well spent.</p>
<p>Do not leave without trying juju dhau — the famous "king curd" of Bhaktapur, served in small clay pots. Thick, sweet, and slightly tangy, it is the finest yoghurt you will taste in Nepal.</p>

<h2>Practical Tips</h2>
<ul>
  <li>Hire a registered guide for Durbar Square; unofficial guides are common and often unreliable.</li>
  <li>Wear clothes that cover your shoulders and knees — many temples require it.</li>
  <li>Visit on a Tuesday or Saturday when the temples are busiest and the rituals most vivid.</li>
  <li>Bhaktapur is best done as a half-day trip; combine it with Changu Narayan temple nearby.</li>
  <li>Keep small denominations of Nepali rupees for entry fees, prasad (offerings), and tea.</li>
</ul>
`,
  },
  {
    slug: 'weekend-in-pokhara',
    title: 'A Weekend in Pokhara: Lakeside Cafes, Paragliding, and Sunset Viewpoints',
    category: 'City Travel',
    author: 'Samir Thapa',
    date: 'June 19, 2026',
    readTime: '5 min read',
    emoji: '🚣',
    color: 'from-cyan-500 to-blue-700',
    summary: 'A complete itinerary for first-time city travelers in Pokhara, covering Phewa lake boat rides, peace stupa hike, and early morning Sarangkot views.',
    content: `
<p>Pokhara is Nepal's adventure capital — a laid-back lakeside city framed by the Annapurna range that somehow manages to be equally perfect for adrenaline junkies and people who just want to sit by the water with a good book. Here is how to spend a weekend doing both.</p>

<h2>Day 1: The Lake, The Stupa, The Sunset</h2>
<h3>Morning — Phewa Lake</h3>
<p>Wake up early and rent a rowing boat on Phewa Tal. The lake is glassy at dawn, the mountains are reflected perfectly on the surface, and the only sounds are birds and the occasional splash of a paddle. Row to the small island in the middle and visit the Tal Barahi Temple — a two-roofed pagoda dedicated to the goddess Barahi. Remove your shoes before entering.</p>

<h3>Afternoon — Lakeside Cafes</h3>
<p>Pokhara's Lakeside neighbourhood (Baidam) is a long strip of cafes, gear shops, and guesthouses. Have lunch at one of the rooftop restaurants — momos (steamed dumplings) or dal bhat (the national lentil and rice dish) are both excellent here. Browse the trekking gear shops if you are planning an Annapurna trek next.</p>

<h3>Evening — Peace Stupa</h3>
<p>The World Peace Stupa sits on a hilltop south of the lake and is reached either by a 45-minute hike through forest (start from the boat landing at Anadu) or by taxi to the top. Either way, time your arrival for sunset. The view takes in the entire Annapurna Himalayan range — Dhaulagiri, Annapurna I through IV, Machhapuchhre (Fishtail), and Manaslu — turning pink and then gold as the sun drops behind the Pokhara Valley.</p>

<h2>Day 2: Up in the Air</h2>
<h3>Pre-dawn — Sarangkot</h3>
<p>The 4:30 AM taxi ride to Sarangkot viewpoint is non-negotiable. Wrap up warm (it is cold before dawn at 1592m), bring a thermos of tea, and watch the sun rise over the Himalayas. As the light catches the peaks, they glow in shades of red and orange that no photograph ever quite captures. By 7 AM the light has changed, the tourists have thinned, and paragliders are launching from the ridge just below.</p>

<h3>Morning — Paragliding</h3>
<p>Pokhara is one of the best paragliding destinations in the world, with reliable thermals, stunning scenery, and a lakeside landing strip. A 30-minute tandem flight with a certified pilot costs around NPR 8,000–12,000. You launch from Sarangkot, spiral upward on thermals, then swoop down past Phewa Lake for a smooth grass landing. Go with a reputable operator that is registered with the Civil Aviation Authority of Nepal.</p>

<h3>Afternoon — Davis Falls and Gupteshwar Cave</h3>
<p>Davis Falls (locally Devi's Falls) is a dramatic underground waterfall where the Pardi Khola river disappears into a rocky gorge. Just across the road is Gupteshwar Mahadev Cave — a limestone cavern with stalactites and a Shiva shrine that connects underground to Davis Falls. Both are easily reached by taxi from Lakeside.</p>

<h2>Where to Stay</h2>
<p>Lakeside has every budget covered, from USD 6 dormitory beds to smart boutique hotels with mountain-view balconies. Book one night on the north end of Lakeside (quieter) and one on the south (closer to the main drag of restaurants).</p>

<h2>Getting There</h2>
<p>Pokhara is a 6–7 hour bus ride from Kathmandu (NPR 700–1,200 by tourist bus) or a 25-minute flight (from USD 80 one-way). The tourist buses depart from Kantipath in Thamel; book a day ahead in season.</p>
`,
  },
  {
    slug: 'bardiya-vs-chitwan-national-park',
    title: 'Bardiya vs Chitwan: Choosing the Best National Park Safari',
    category: 'Wildlife and National Parks',
    author: 'Anjali Shrestha',
    date: 'June 15, 2026',
    readTime: '6 min read',
    emoji: '🦏',
    color: 'from-emerald-600 to-green-800',
    summary: 'Compare safari routes, tiger spotting probabilities, lodging availability, and transportation access between Nepal\'s two top wildlife hubs.',
    content: `
<p>Nepal is not typically the first destination that comes to mind for a wildlife safari — but it should be. The country is home to the one-horned rhinoceros, the Bengal tiger, the Gangetic river dolphin, gharial crocodiles, wild elephants, sloth bears, and over 600 species of birds. The question is: which park do you choose?</p>

<h2>Chitwan National Park</h2>
<p>Chitwan, a UNESCO World Heritage Site in the Terai lowlands, is Nepal's oldest and most visited national park. It covers 952 km² and the surrounding buffer zone adds another 750 km². The park town of Sauraha is well-developed, with dozens of jungle lodges, restaurants, and a Tharu cultural museum.</p>

<h3>What you will see</h3>
<p>Chitwan has the highest density of one-horned rhinos in the world — spotting one (or five) on a jungle walk or jeep safari is virtually guaranteed. Tiger sightings are less certain but the park has a healthy population of around 100; early morning jeep safaris give the best odds. The park is also famous for its bird life — spring mornings are extraordinary.</p>

<h3>Activities</h3>
<ul>
  <li>Jeep safari (morning and afternoon options)</li>
  <li>Guided jungle walk (2–3 hours on foot with a naturalist and armed guard)</li>
  <li>Canoe ride on the Rapti river (excellent for rhinos and birds)</li>
  <li>Elephant bathing experience (note: avoid camps that still use riding)</li>
  <li>Tharu village cultural walk</li>
</ul>

<h3>Getting there</h3>
<p>Chitwan is 150 km south-west of Kathmandu — a 4–5 hour tourist bus ride (NPR 700–800) or a 25-minute flight to Bharatpur Airport (USD 80+). Most lodges include transfers from Bharatpur.</p>

<h2>Bardiya National Park</h2>
<p>Bardiya is Nepal's best-kept secret. Located in the far west of the Terai, this 968 km² park sees a fraction of Chitwan's visitors — which means quieter trails, more authentic wildlife encounters, and a genuine wilderness feeling. The park has one of the highest concentrations of Bengal tigers in South Asia, and tiger encounter rates have reportedly been climbing steadily.</p>

<h3>What you will see</h3>
<p>The chance of seeing a tiger in Bardiya is statistically higher than in Chitwan, particularly in the dry season (March–May) when animals congregate around water. The park also has large herds of barasingha (swamp deer), wild elephants, and the endangered Gangetic dolphin in the Karnali River.</p>

<h3>Activities</h3>
<ul>
  <li>Jeep safari and guided jungle walks</li>
  <li>River rafting on the Karnali (one of Nepal's best whitewater rivers)</li>
  <li>Birdwatching along the Babai River</li>
  <li>Community homestays in Tharu villages</li>
</ul>

<h3>Getting there</h3>
<p>Bardiya requires more effort: it is a 12-hour bus ride from Kathmandu, or a flight to Nepalgunj (1 hour, from USD 100) followed by a 2-hour drive. That distance is also what keeps it wild.</p>

<h2>Which Should You Choose?</h2>
<table>
  <thead><tr><th>Factor</th><th>Chitwan</th><th>Bardiya</th></tr></thead>
  <tbody>
    <tr><td>Accessibility</td><td>Easy (4–5 hrs from KTM)</td><td>Hard (12+ hrs or flight)</td></tr>
    <tr><td>Tiger probability</td><td>Medium</td><td>High</td></tr>
    <tr><td>Rhino sightings</td><td>Excellent</td><td>Good</td></tr>
    <tr><td>Crowd level</td><td>Busy in season</td><td>Quiet year-round</td></tr>
    <tr><td>Lodge quality</td><td>Wide range</td><td>Fewer, more rustic</td></tr>
    <tr><td>Best for</td><td>Short trips, families</td><td>Serious wildlife watchers</td></tr>
  </tbody>
</table>

<p>If you have a tight schedule, go to Chitwan. If you have 4+ nights and want a real wilderness experience with better tiger odds, go to Bardiya — you will not regret the journey.</p>
`,
  },
  {
    slug: 'nepal-natural-water-resources',
    title: 'Glacial Lakes and Rivers: Understanding Nepal\'s Water Resources',
    category: 'Natural Resources',
    author: 'Dr. Ramesh Adhikari',
    date: 'June 11, 2026',
    readTime: '7 min read',
    emoji: '🌊',
    color: 'from-teal-500 to-cyan-700',
    summary: 'How the snowmelt from massive Himalayan giants like Annapurna and Everest feeds Nepal\'s fast-flowing white rivers, attracting rafters globally.',
    content: `
<p>Nepal is the water tower of Asia. Locked within its borders are some 6,000 rivers and rivulets, over 3,800 glacial lakes, and a snowpack that feeds river systems sustaining more than a billion people downstream in India and Bangladesh. For the traveller, this abundance of water means spectacular scenery, world-class rafting, and a remarkable variety of mountain lakes — from the turquoise jewel of Rara to the sacred mirror of Gosaikunda.</p>

<h2>The Glaciers: Nepal's Frozen Reservoirs</h2>
<p>Nepal's northern border is defined by the highest mountain range on earth, and the glaciers that descend from it represent the third-largest freshwater reserve on the planet (after the polar ice caps). The Khumbu Glacier, flowing south from the Western Cwm of Everest, is 17 km long and feeds the Dudh Koshi river. The Ngozumpa Glacier in the Gokyo valley is the longest glacier in the Himalayas.</p>
<p>These glaciers are retreating — some by 30–50 metres per year — as a result of climate change. This retreat is creating and enlarging glacial lakes, known as glacial lake outburst floods (GLOFs), which periodically burst through moraine dams and send walls of water and debris downstream.</p>

<h2>Sacred Lakes of the Himalayas</h2>
<h3>Gosaikunda</h3>
<p>At 4,380 metres in the Langtang region, Gosaikunda is a sacred Hindu and Buddhist lake believed to have been formed when Shiva thrust his trident into the mountainside. During the full moon of Shrawan (July–August), thousands of Hindu pilgrims undertake the 2-day trek from Dhunche to bathe in its waters, believing it cures disease and grants moksha (liberation). The lake is frozen from November to April.</p>

<h3>Rara Lake</h3>
<p>In the remote far-west of Nepal, Rara Lake is the country's largest lake and arguably its most beautiful. At 2,990 metres, it sits inside Rara National Park — one of the least-visited parks in Nepal — surrounded by forests of Himalayan oak, pine, and rhododendron. The water shifts from deep blue to emerald green depending on the hour. Getting here requires a flight to Jumla or Talcha and then a 2-day trek.</p>

<h3>Tilicho Lake</h3>
<p>At 4,919 metres, Tilicho is one of the highest lakes in the world, accessible via a challenging side-trip from the Annapurna Circuit. The approach crosses a dramatically exposed trail along a crumbling scree slope — it is dangerous in poor weather but the view of the lake, ringed by glaciers and the walls of the Annapurna massif, is unforgettable.</p>

<h2>The Rivers: Veins of the Nation</h2>
<p>Nepal's rivers fall into three major drainage systems: the Koshi in the east, the Gandaki in the centre, and the Karnali in the west. All originate in the high Himalayas and cut through the middle hills before joining the Ganges in India.</p>

<h3>Trishuli River</h3>
<p>The most accessible whitewater river in Nepal, the Trishuli flows west of Kathmandu and is the standard choice for a day-trip or weekend rafting excursion. The rapids are Class III — challenging enough to be exciting, manageable enough for beginners. The 2-hour drive from Kathmandu makes it an easy add-on to any Pokhara road trip.</p>

<h3>Karnali River</h3>
<p>The Karnali is Nepal's longest and most powerful river, and its upper reaches offer some of the most challenging whitewater in Asia — Class IV and V rapids through remote canyons that take 9–10 days to raft. It is not for the faint-hearted, but those who make the journey describe it as life-changing.</p>

<h3>Seti River</h3>
<p>The Seti ("white" in Nepali) earns its name from its milky, glacial-flour-tinged water. It flows through Pokhara and is notable for a peculiar phenomenon: for several kilometres it flows underground, visible only through gaps in the rock. The Seti is also one of Nepal's gentlest rafting rivers — ideal for families.</p>
`,
  },
  {
    slug: 'dashain-tihar-autumn-festivals',
    title: 'Dashain and Tihar: Experiencing Nepal\'s Biggest Autumn Festivals',
    category: 'Festivals',
    author: 'Nisha Pathak',
    date: 'June 08, 2026',
    readTime: '9 min read',
    emoji: '🪔',
    color: 'from-orange-500 to-red-600',
    summary: 'Learn about the rituals, flying bamboo swings, colorful flower garlands, and family celebrations during the most festive season in Nepal.',
    content: `
<p>If you want to experience Nepal at its most joyful, exuberant, and alive — come in autumn. The weeks after the monsoon clears bring clear skies, brilliant views of the Himalayas, and back-to-back festivals that transform every street, every household, and every face in the country. The two biggest are Dashain and Tihar, and they are as different from each other as Diwali is from Christmas.</p>

<h2>Dashain: The Triumph of Good Over Evil</h2>
<p>Dashain (also spelled Dasain or Vijaya Dashami) is the most important Hindu festival in Nepal, celebrated over 15 days in September or October (following the lunar calendar). It commemorates the victory of the goddess Durga over the demon Mahishasura — a victory of good over evil, light over darkness, knowledge over ignorance.</p>

<h3>The Rituals</h3>
<p>The festival begins with Ghatasthapana — the planting of barley seeds in a clay pot (kalash) in a specially consecrated room of the home. Over nine days, the seeds sprout into jamara (yellow barley grass), which is distributed as a sacred blessing. Families who own such a kalash tend to it carefully throughout the nine nights.</p>
<p>The most intense day is Maha Nawami — the ninth day — when animal sacrifice takes place at temples across the country. Goats, buffaloes, and ducks are offered to Durga in a tradition that goes back centuries. The sight can be confronting for foreign visitors; if you are uncomfortable, it is worth knowing that the meat is distributed to those present and nothing is wasted.</p>
<p>On Vijaya Dashami — the tenth and most auspicious day — families gather for tika. Elders place a crimson mark of yogurt, rice, and abir (vermillion powder) on the foreheads of younger family members, along with jamara. This is accompanied by long blessings, exchanges of gifts, and feasts that go on through the night.</p>

<h3>Bamboo Swings (Ping)</h3>
<p>One of the most distinctive and photogenic elements of Dashain is the giant bamboo swing — called ping — erected at crossroads throughout Nepal. These are not gentle garden swings: they stand 5–8 metres tall, are made from freshly cut bamboo and rope, and are ridden by children (and brave adults) who swing out over the street at considerable height. The construction of a community ping is a communal effort, and riding it is considered auspicious during Dashain.</p>

<h2>Tihar: The Festival of Lights</h2>
<p>Tihar arrives roughly two weeks after Dashain and lasts five days. Known as the Nepali equivalent of Diwali, it is a festival of light, music, and the celebration of the bonds between humans and animals.</p>

<h3>Day by Day</h3>
<p><strong>Day 1 — Kaag Tihar (Crow Day):</strong> Crows, considered messengers of Yama (the god of death), are honoured with food placed on rooftops at dawn. A crow cawing outside your house on this day is considered an auspicious sign.</p>
<p><strong>Day 2 — Kukur Tihar (Dog Day):</strong> The most beloved day for foreigners — every dog in Nepal, including strays, receives garlands of marigolds, tika, and treats. Dogs are seen as guardians of the afterlife, and this is the day they are thanked for their service.</p>
<p><strong>Day 3 — Gai/Laxmi Tihar:</strong> Cows are garlanded in the morning. At night, the festival of Lakshmi arrives — the goddess of wealth and prosperity. Every home is lit with oil lamps, candles, and electric lights to welcome her. The streets of Kathmandu glow gold and the smell of mustard oil and marigolds fills the air.</p>
<p><strong>Day 4 — Mha Puja (Newari New Year):</strong> Celebrated by the Newar community as the start of their new year — a night of ritual self-worship, drawing mandalas, and family gatherings.</p>
<p><strong>Day 5 — Bhai Tika:</strong> Sisters put a seven-colour tika on their brothers' foreheads and pray for their long life. Brothers give gifts in return. The ritual is elaborate and beautiful — a formal ceremony of sibling love.</p>

<h2>Experiencing the Festivals as a Visitor</h2>
<p>Both festivals are welcoming to foreigners. You are likely to be invited to someone's home for tika during Dashain — accept enthusiastically. During Tihar, wander through Thamel or Patan in the evening and you will find groups of young people performing Deusi and Bhailo — traditional songs sung door-to-door in exchange for gifts and money, a kind of Nepali carol-singing.</p>
<p>Book accommodation well in advance for October travel. Hotels fill up quickly, internal flights are packed, and buses run on reduced schedules during peak festival days.</p>
`,
  },
  {
    slug: 'lifestyle-high-altitude-sherpas',
    title: 'Sherpa Life: How Local Communities Thrive at High Altitudes',
    category: 'Lifestyle',
    author: 'Dr. Nima Wangdu',
    date: 'June 05, 2026',
    readTime: '8 min read',
    emoji: '⛺',
    color: 'from-indigo-500 to-purple-700',
    summary: 'An inside look at the diets, training, religious values, and daily routines of families living in the shadow of Mount Everest.',
    content: `
<p>The word "Sherpa" has entered global vocabulary as a synonym for mountain guide — but it is first and foremost the name of an ethnic group, the Sherpa people, who migrated from the Kham region of Tibet roughly 500 years ago and settled in the high-altitude valleys of north-eastern Nepal. Their story is one of the most remarkable human adaptations in history.</p>

<h2>The Science of High-Altitude Adaptation</h2>
<p>Life above 3,000 metres is physiologically punishing for most humans. The reduced air pressure at altitude means less oxygen per breath, and the body struggles to deliver adequate oxygen to muscles and organs. Most lowlanders experience acute mountain sickness (AMS) — headache, nausea, fatigue — above 2,500 metres.</p>
<p>Sherpas are different. Genetic studies published in Nature Genetics have identified specific mutations in the EPAS1 gene (sometimes called the "superathlete gene") that allow Sherpas to use oxygen far more efficiently than lowlanders. Their haemoglobin levels at altitude are paradoxically lower than a typical acclimatized mountaineer's — but this thinner blood flows faster to the brain and extremities, reducing the risk of stroke and frostbite.</p>
<p>Beyond genetics, Sherpas grow up in conditions that develop extraordinary cardiovascular fitness from childhood. Children walk hours to school at elevations above 3,000 metres every day.</p>

<h2>Daily Life in a Sherpa Village</h2>
<p>The archetypal Sherpa village is Namche Bazaar (3,440 metres) — a horseshoe-shaped settlement perched above the Bhote Kosi gorge in the Khumbu region. Namche has grown dramatically in recent decades as a trekking hub, but step 30 minutes off the main trail and you find villages where the rhythms of life have changed little in centuries.</p>
<p>A typical day begins before dawn. Women tend to the dzopkyo (yak-cow hybrids) and prepare tsampa — roasted barley flour mixed with butter tea and formed into a dense, calorie-rich dough that is the Sherpa dietary staple. Butter tea (po cha) is not to everyone's taste — it is salty, fatty, and thick — but at altitude it provides essential calories and hydration.</p>
<p>Agricultural plots, growing barley, potatoes, and buckwheat at altitudes where most crops refuse to grow, are tended through the brief summer months. Potatoes arrived in the Khumbu only in the 19th century but have become central to the Sherpa diet and economy.</p>

<h2>Buddhism and Community Life</h2>
<p>Sherpa culture is inseparable from Tibetan Buddhism. Every village has a gompa (monastery) decorated with thangka paintings, butter lamp offerings, and the sound of monks chanting. The gompa is the social centre of the village — where festivals are held, disputes are mediated, and marriages are blessed.</p>
<p>Prayer flags hang from every rooftop and mountain pass. Mani walls — long stone walls carved with the mantra Om Mani Padme Hum — line the approaches to villages. Chortens (stupas) mark every trail junction. Buddhism is not a Sunday ritual for Sherpas; it permeates the entire texture of daily existence.</p>
<p>The festival of Mani Rimdu, held at Tengboche Monastery each November, is one of the most spectacular religious events in Nepal — three days of masked dances, fire offerings, and blessing ceremonies that draw Sherpas from across the Khumbu and, increasingly, trekkers from around the world.</p>

<h2>The Climbing Economy and Its Costs</h2>
<p>The Sherpa economy was transformed by mountaineering. Since Tenzing Norgay stood on the summit of Everest with Edmund Hillary in 1953, Sherpa high-altitude workers have become essential to almost every major Himalayan expedition. The pay is excellent by Nepali standards — an experienced Everest Sherpa can earn USD 5,000–10,000 per season — but the risks are real.</p>
<p>The 2014 Khumbu Icefall avalanche, which killed 16 Sherpa high-altitude workers in a single morning, provoked a long-overdue conversation about the disparity between the risks borne by Sherpas and the protections afforded to them. Since then, insurance requirements have improved, but the fundamental asymmetry of risk remains.</p>
<p>Many Sherpa families are now sending their children to Kathmandu and abroad for education, hoping to break the dependence on high-altitude guiding. But the mountains are in the blood — and every spring, a new generation of Sherpas makes the crossing into the death zone.</p>
`,
  },
  {
    slug: 'ghalegaun-village-tour-gurung',
    title: 'Gurung Hospitality: Ghalegaun Homestay and Cultural Village Tour',
    category: 'Village Tour',
    author: 'Prem Gurung',
    date: 'June 02, 2026',
    readTime: '6 min read',
    emoji: '🏡',
    color: 'from-lime-600 to-green-700',
    summary: 'Ditch luxury hotels for a warm village home. Enjoy traditional dance performances, organic meals, and direct community interaction.',
    content: `
<p>There is a type of travel that cannot be purchased at any five-star hotel — the experience of sleeping in someone's home, eating food grown in the field behind the kitchen, and sitting by a fire while the grandmother of the house tells stories in a language you do not understand but somehow follow perfectly. In Nepal, that experience is available in its finest form in the Gurung villages of the Annapurna foothills, and nowhere more so than in Ghalegaun.</p>

<h2>Where is Ghalegaun?</h2>
<p>Ghalegaun ("Ghale village" in Nepali) sits at 1,980 metres in the Lamjung district, roughly 6 hours from Kathmandu by road and a 45-minute walk uphill from the roadhead at Khudi (near Besisahar, the gateway to the Annapurna Circuit). The village is home to the Gurung people — one of Nepal's hill ethnic groups, famous for their service as Gurkha soldiers, their expertise as mountain guides, and their extraordinary hospitality.</p>

<h2>The Homestay Experience</h2>
<p>Ghalegaun has developed a community-run homestay network that is a model for sustainable village tourism across Nepal. Each household takes turns hosting trekkers; the income is shared equitably across the community. Your room will be simple — clean beds, wool blankets, a shared bathroom — but the experience more than compensates.</p>
<p>Breakfast typically means fresh vegetables from the garden, handmade roti, eggs from the family's chickens, and milk tea so strong it will power you through a morning's walking. Dinner is dal bhat — but the Gurung version, with local greens (gundruk or sinki), house-made ghee, and sometimes a dish of wild mushrooms foraged from the forest above the village.</p>

<h2>Cultural Performances</h2>
<p>What sets Ghalegaun apart from many village homestay programmes is the quality and authenticity of its cultural shows. After dinner, the village gathers in the courtyard. Young men and women in traditional Gurung dress — embroidered cholo blouses, patuka waistbands, distinctive laure (gold nose rings) for the women — perform rodhi songs and dances that have been passed down through generations.</p>
<p>The rodhi tradition is the Gurung equivalent of a social club — young people historically gathered in the evenings to sing, dance, and court. The songs are playful, often flirtatious, and accompanied by the madal (a double-headed drum) and the tungna (a Gurung lute). Being invited to join in is an honour — attempt it even if you have two left feet.</p>

<h2>Walks Around the Village</h2>
<p>The landscape around Ghalegaun is extraordinary. A 2-hour morning walk takes you through terraced buckwheat fields, forests of pine and rhododendron, and community water mills still grinding grain by waterwheel. The views of the Annapurna and Lamjung Himal are available from multiple points along the ridge. A longer walk (4–5 hours) connects to the village of Ghaleswor on the Marsyangdi river.</p>
<p>The village itself rewards slow walking. Every stone-paved lane has something — a chautara (resting platform under a pipal tree) where old men play cards, a small Buddhist shrine decorated with marigolds, children chasing goats, a woman weaving dhaka cloth on a backstrap loom in her doorway.</p>

<h2>How to Visit</h2>
<ul>
  <li><strong>Getting there:</strong> Tourist bus from Kathmandu to Besisahar (5–6 hours, NPR 500–700), then local jeep or bus to Khudi, then 45-minute walk uphill to the village.</li>
  <li><strong>Duration:</strong> Minimum 1 night, ideally 2. The second morning is when you really settle in.</li>
  <li><strong>Cost:</strong> Homestay packages (room + dinner + breakfast + cultural show) run approximately NPR 1,500–2,500 per person per night.</li>
  <li><strong>What to bring:</strong> Cash only (no ATMs nearby), a sleeping bag liner, modest clothing for the cultural performance, and a small gift for the household (fruit, biscuits, or pencils for the children).</li>
  <li><strong>Best season:</strong> March–April (rhododendrons in bloom) and October–November (clear skies, harvest season).</li>
</ul>

<p>Ghalegaun will not give you Instagram-perfect infinity pools or a spa menu. What it gives you is something far rarer: the feeling, even briefly, of belonging somewhere.</p>
`,
  },
];

export function getStaticPost(slug: string): StaticPost | undefined {
  return STATIC_POSTS.find((p) => p.slug === slug);
}
