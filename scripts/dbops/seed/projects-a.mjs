// Seeded dev projects, part A. Abstracts are original text written for the dev seed.
export const projectsA = [
  {
    key: "P01", owner: "andrea", institution: "University of the Philippines", campus: "Diliman",
    title: "Bantay-Baha: Low-Cost Ultrasonic Flood Sensors and SMS Alerts for Marikina River Barangays",
    topics: ["Smart Cities & IoT", "Public Safety & Governance"], dateStarted: "2025-01", dateEnded: "2025-11",
    contributors: ["Andrea Mae Villanueva", "Luis Gabriel Santiago", "Rica Joy Manalo"],
    links: ["https://github.com/bantay-baha/flood-sensor-node", "https://github.com/bantay-baha/alert-dashboard", "https://dspace.upd.edu.ph/handle/upd-eee/2025-1187"],
    demos: ["p01-sensor", "p01-dashboard", "p01-sms"],
    abstract: `Marikina City has one of the most mature flood warning programs in Metro Manila, yet residents of the smaller riverside barangays still describe learning about rising water from neighbors, social media posts, or the sound of the river itself. City-level gauges are few and far apart, and the official alarm stages are announced for the whole river rather than for a particular street. This project designed, built, and field-tested Bantay-Baha, a network of low-cost ultrasonic water-level sensors that publish readings every two minutes and send SMS alerts to registered households when the water crosses locally defined thresholds.

Each sensor node combines a weatherproof ultrasonic rangefinder, an ESP32 microcontroller, a small solar panel with a lithium iron phosphate battery, and a LoRa radio that relays readings to a gateway at the barangay hall. The gateway forwards data to a cloud dashboard and to an SMS service that sends short alerts in Filipino and English. Thresholds were set together with barangay disaster risk reduction officers by walking the riverbank and marking the heights at which specific streets, a day care center, and an evacuation route begin to flood.

Five nodes were installed on bridge pillars and riverbank walls in three barangays and operated through the 2025 southwest monsoon season, including two typhoon-enhanced rainfall events. Compared against manual staff gauge readings, the sensors had a mean absolute error of 2.8 centimeters, and the network delivered 97.4 percent of expected readings. During the heaviest event, the first street-level alert reached 1,140 registered numbers an average of 41 minutes before water entered the lowest marked street, which officers used to start the pre-emptive evacuation of 63 families.

Interviews with 24 residents and 6 officials showed that alerts naming a familiar landmark were trusted more than numeric water levels. The study also documents failure modes, including floating debris that briefly blocked one sensor and SMS delays during network congestion. The hardware design, firmware, and dashboard are released as open source so that other barangays can adapt the system to their own rivers and creeks.`,
  },
  {
    key: "P02", owner: "carlo", institution: "Central Luzon State University",
    title: "Palay Doktor: An Offline Mobile Convolutional Neural Network for Rice Leaf Disease Detection",
    topics: ["AI & Data Science", "Agriculture & Food"], dateStarted: "2024-08", dateEnded: "2025-06",
    contributors: ["Carlo Emmanuel Pascual", "Shaira Mae Dizon", "Kevin Joseph Manuel"],
    links: ["https://github.com/palay-doktor/palay-doktor-android", "https://huggingface.co/palay-doktor/rice-leaf-mobilenet-v3", "https://data.clsu.edu.ph/datasets/rice-leaf-nueva-ecija-2025"],
    demos: ["p02-app", "p02-leaf"],
    abstract: `Rice farmers in Nueva Ecija lose a meaningful share of each harvest to leaf diseases that are treatable when recognized early, but agricultural technicians are stretched across many barangays and farmers often wait days for a field visit. Existing image-based disease classifiers are usually trained on clean laboratory photographs and depend on a stable internet connection, which limits their usefulness in the middle of a paddy. This study developed Palay Doktor, an Android application that identifies common rice leaf diseases entirely on the device and explains the recommended next step in Filipino.

The team assembled a dataset of 9,860 field photographs taken by farmers and technicians across 14 municipalities during the 2024 wet season and the 2025 dry season. Images were labeled by two plant pathologists into six classes: bacterial leaf blight, brown spot, leaf blast, tungro, sheath blight, and healthy. Photographs were deliberately kept in their messy field conditions, including uneven lighting, water droplets, partial occlusion, and mixed infections, and a separate test set was collected from municipalities that did not appear in training.

Several lightweight architectures were compared, and a quantized MobileNetV3 model with test-time augmentation offered the best balance of accuracy and speed. On the held-out municipalities, the model reached a macro F1 score of 0.89 and ran in under 180 milliseconds on a three-year-old budget phone. Grad-CAM visualizations were reviewed with the pathologists to confirm that predictions relied on lesion regions rather than background soil or sky. The application stores results locally and syncs anonymized detections when a signal is available, giving municipal agriculture offices a rough map of where outbreaks are emerging.

A four-week field trial with 52 farmers found that most users could photograph and interpret a result without assistance after a single demonstration. Farmers valued the treatment advice and the option to send a result to their technician, but asked for guidance on fertilizer timing, which is outside the current scope. The model, labeled dataset, and application source are shared openly for further research.`,
  },
  {
    key: "P03", owner: "johncarlo", institution: "Cebu Technological University", campus: "Main",
    title: "Forecasting Dengue Outbreaks in Metro Cebu Using Weather and Barangay Case Surveillance Data",
    topics: ["Health & Medicine", "AI & Data Science"], dateStarted: "2024-06", dateEnded: "2025-04",
    contributors: ["John Carlo Aquino", "Mae Ann Cabahug", "Jessa Mae Tumulak"],
    links: ["https://github.com/ctu-dengue-watch/forecast-models", "https://repository.ctu.edu.ph/handle/ctu-ccict/2025-0318"],
    demos: [],
    abstract: `Dengue remains one of the most persistent public health problems in Central Visayas, with seasonal surges that strain city health offices and hospital emergency rooms. Health officers currently respond to case counts after they rise, partly because surveillance reports arrive with a delay and partly because no simple tool translates weather conditions into an expected change in risk for a specific area. This project built and evaluated short-term dengue forecasting models for the barangays of Cebu City, Mandaue City, and Lapu-Lapu City.

The study combined six years of weekly dengue case reports aggregated at the barangay level, provided under a data sharing agreement with the city health offices, with rainfall, temperature, and humidity records from PAGASA stations and satellite-derived vegetation indices. All case data were de-identified before analysis. The team compared a seasonal baseline, a negative binomial regression with lagged weather terms, a gradient-boosted tree model, and a long short-term memory network, each predicting case counts four and eight weeks ahead.

The gradient-boosted model performed best overall, reducing mean absolute error by 31 percent against the seasonal baseline at the four-week horizon. Accumulated rainfall eight to ten weeks earlier and the number of consecutive warm nights were the strongest predictors, which matches the known breeding and incubation cycle of Aedes mosquitoes. At the eight-week horizon accuracy dropped considerably, but the model still identified most barangays that later crossed the epidemic threshold, with a sensitivity of 0.78 and a false alarm rate the health officers considered acceptable for planning purposes.

To make the forecasts usable, the team built a simple weekly report that ranks barangays by expected risk and highlights those where the forecast changed sharply. A review with nine health workers suggested that the ranking was more useful than raw predicted counts, and that forecasts would be most valuable for scheduling clean-up drives and larvicide distribution. The study discusses limitations including underreporting, changes in testing practices, and the effect of population movement between cities.`,
  },
  {
    key: "P04", owner: "patricia", institution: "Ateneo de Manila University",
    title: "Kwentong Bayan: A Gamified Filipino Reading Comprehension App for Grade 4 Learners",
    topics: ["Education & Learning"], dateStarted: "2024-11", dateEnded: "2025-08",
    contributors: ["Patricia Anne Mendoza", "Miguel Antonio Reyes", "Clarisse Joy Tan"],
    links: ["https://github.com/kwentong-bayan/reader-app", "https://kwentongbayan.pages.dev", "https://archium.ateneo.edu/theses-dissertations/2025-kwentong-bayan"],
    demos: ["p04-app", "p04-class"],
    abstract: `National and international assessments continue to show that many Filipino learners finish the early grades without the reading comprehension skills expected for their level, and the gap widened after extended school closures. Teachers in large public school classes have limited time to give individual reading practice, and many digital reading materials are either in English only or designed as plain e-books with little feedback. This project designed and evaluated Kwentong Bayan, a tablet application that uses illustrated Philippine folk tales and short game mechanics to build reading comprehension in Filipino for Grade 4 learners.

The application presents each story in short scenes with narration that can be switched on or off, followed by questions targeting literal recall, vocabulary in context, sequencing, and inference. Learners earn stars and unlock new stories, while a teacher view summarizes which comprehension skills each learner struggles with. Twenty stories were adapted with the help of two Filipino language teachers, and all questions were aligned with the Department of Education's most essential learning competencies.

The app was evaluated through a quasi-experimental study in two public elementary schools in Quezon City. Four sections used the app for 30 minutes, three times a week, over eight weeks, while four comparable sections continued regular reading activities. Using a validated Filipino reading comprehension test administered before and after the intervention, the app group improved by an average of 14.2 points compared with 6.8 points for the comparison group, a statistically significant difference with a moderate effect size. Gains were largest for inference questions, which teachers noted are usually the hardest to practice in class.

Classroom observations and focus groups with 32 learners and 8 teachers showed high engagement, with learners especially enjoying stories set in familiar places. Teachers valued the skill summaries but asked for printable worksheets for learners without regular tablet access. Shared devices and unstable charging were the main practical constraints. The study offers design recommendations for culturally grounded reading software in Philippine classrooms.`,
  },
  {
    key: "P05", owner: "joshua", institution: "Technological Institute of the Philippines", campus: "Quezon City",
    title: "Measuring the Emissions Impact of Jeepney Modernization on Five Quezon City Routes",
    topics: ["Environment & Sustainability", "Smart Cities & IoT"], dateStarted: "2024-07", dateEnded: "2025-05",
    contributors: ["Joshua Dela Cruz", "Renz Aldrin Villareal", "Kimberly Anne Sarmiento"],
    links: ["https://github.com/tipqc-transport-lab/jeepney-emissions", "https://zenodo.org/records/tipqc-jeepney-emissions-2025"],
    demos: [],
    abstract: `The Public Utility Vehicle Modernization Program aims to replace traditional jeepneys with newer units that meet Euro 4 or electric standards, and its environmental benefits are often cited in public debate. However, few studies have measured actual emissions on Philippine routes, where stop-and-go traffic, frequent loading stops, and overloading can make real-world performance differ greatly from laboratory ratings. This project measured and compared the on-road emissions and energy use of traditional jeepneys, Euro 4 modern jeepneys, and electric modern jeepneys on five routes in Quezon City.

The team built a portable monitoring kit combining a GPS logger, an OBD-II reader where available, and low-cost particulate matter and carbon monoxide sensors calibrated against a reference instrument at the institute's laboratory. Over twelve weeks, the kit rode on 186 complete trips across morning, midday, and evening periods. For electric units, energy use was recorded from the vehicle's battery management system and converted to emissions using the Luzon-Visayas grid emission factor.

Per passenger-kilometer, Euro 4 modern jeepneys produced 38 percent less carbon dioxide and 71 percent less fine particulate matter than traditional units, while electric jeepneys reduced carbon dioxide by 62 percent after accounting for grid electricity. The benefits were smallest on the most congested route, where idling time exceeded 40 percent of total trip time. Ridership was a major factor: modern units with low occupancy during midday trips sometimes had higher emissions per passenger than full traditional jeepneys, suggesting that route rationalization and dispatching matter as much as vehicle technology.

The study also estimates exposure for drivers and passengers, finding that particulate levels inside traditional jeepneys frequently exceeded the World Health Organization's 24-hour guideline during peak hours. The results are presented in a route-level dashboard intended for transport planners and cooperatives. The authors discuss limitations including sensor drift, the small number of electric units available, and the need for longer monitoring across seasons.`,
  },
  {
    key: "P06", owner: "kristine", institution: "University of the Philippines", campus: "Los Baños",
    title: "Microplastic Abundance in Cage-Cultured Tilapia from Laguna de Bay",
    topics: ["Environment & Sustainability", "Agriculture & Food", "Health & Medicine"], dateStarted: "2024-08", dateEnded: "2025-07",
    contributors: ["Kristine Joy Bautista", "Arvin Paul Mercado"],
    links: ["https://github.com/uplb-aquatic-lab/laguna-microplastics", "https://www.ukdr.uplb.edu.ph/etd-undergrad/2025-ens-0412"],
    demos: ["p06-lab"],
    abstract: `Laguna de Bay supplies a large share of the freshwater fish consumed in Metro Manila and surrounding provinces, and cage culture of Nile tilapia is an important livelihood for lakeshore communities. The lake also receives runoff and wastewater from a rapidly urbanizing watershed, raising concern about plastic pollution and its possible transfer to fish that people eat. This study quantified and characterized microplastics in the water, sediment, and cultured tilapia at six fish cage areas around the lake.

Water and sediment samples were collected during the dry and wet seasons, and 180 market-size tilapia were obtained directly from cage operators. Microplastics were extracted from water using filtration, from sediment using density separation, and from fish gastrointestinal tracts and gills using potassium hydroxide digestion. Particles were counted and sorted by shape, color, and size under a stereomicroscope, and a subset was identified by Fourier transform infrared spectroscopy. Strict contamination controls, including procedural blanks and cotton laboratory clothing, were maintained throughout.

Microplastics were detected in 87 percent of the fish examined, with an average of 4.6 particles per individual, most of them in the gastrointestinal tract. Fibers and fragments dominated, and polyethylene, polypropylene, and polyester were the most common polymers, consistent with packaging, fishing nets, and textile sources. Concentrations in water and sediment were highest at the two sites closest to river mouths draining urban areas, and fish from these sites contained significantly more particles. The wet season samples had higher concentrations, suggesting that runoff is an important pathway.

Because the gastrointestinal tract is usually removed before cooking, direct dietary exposure from fish muscle is likely low, but the results indicate wider contamination of the lake ecosystem. The study recommends regular monitoring by the lake management authority, improved solid waste collection in tributary communities, and better handling of worn cage nets. The dataset and laboratory protocol are shared to support comparable studies in other Philippine lakes.`,
  },
  {
    key: "P07", owner: "isabel", institution: "De La Salle University", campus: "Main",
    title: "Alternative Credit Scoring for Sari-Sari Stores Using Mobile Wallet Transaction Patterns",
    topics: ["Business & Finance", "AI & Data Science"], dateStarted: "2024-09", dateEnded: "2025-08",
    contributors: ["Maria Isabel Lim", "Nathaniel Go", "Bianca Louise Uy"],
    links: ["https://github.com/dlsu-fintech-lab/sarisari-credit", "https://animorepository.dlsu.edu.ph/etdb_finance/2025-sarisari-credit"],
    demos: [],
    abstract: `Sari-sari stores are the backbone of neighborhood retail in the Philippines, yet most owners have no formal credit history and rely on suppliers' informal credit or high-interest lenders to restock. As more store owners accept payments and pay suppliers through mobile wallets, their transaction records may provide a fairer basis for assessing creditworthiness than traditional documents they cannot easily produce. This study examined whether anonymized mobile wallet transaction patterns can predict loan repayment among sari-sari store owners, and whether such a model can be made transparent and fair.

In partnership with a microfinance cooperative, the team analyzed de-identified data from 2,412 store owners who received small inventory loans between 2023 and 2025. Features were derived from twelve months of wallet activity before each loan, including the regularity of incoming payments, the share of supplier payments, weekly sales seasonality, balance volatility, and the length of the account's history. No personal identifiers, contacts, or message content were used, and the study received ethics clearance from the university's research ethics office.

A logistic regression model with carefully engineered features achieved an area under the curve of 0.81 for predicting loans repaid within the agreed term, only slightly below a gradient-boosted model at 0.83, and was preferred because each factor could be explained to borrowers. Regular supplier payments and stable weekly sales were the strongest positive indicators, while sudden balance drops before the loan were associated with missed payments. Fairness checks found no significant difference in approval error rates between male and female owners or between urban and rural stores, although stores with shorter account histories were disadvantaged.

The study proposes a scorecard that combines the model with a short interview by a loan officer, and simulates that it could have extended credit to 18 percent more applicants at the cooperative's existing default rate. The authors discuss consent, data minimization, and the risk of excluding owners who still transact mostly in cash, and recommend that regulators set clear rules for alternative data in lending.`,
  },
  {
    key: "P08", owner: "bea", institution: "Silliman University",
    title: "Telekonsulta Queue: SMS-Based Triage to Reduce Waiting Times in Negros Oriental Rural Health Units",
    topics: ["Health & Medicine", "Smart Cities & IoT"], dateStarted: "2025-01", dateEnded: "2026-02",
    contributors: ["Bea Camille Fernandez", "Jan Lester Sy", "Ma. Kristina Abellana"],
    links: ["https://github.com/telekonsulta/queue-server", "https://github.com/telekonsulta/sms-triage-rules", "https://su-repository.silliman.edu/handle/su/2026-cs-0107"],
    demos: [],
    refs: ["P03", "P18"],
    abstract: `Patients visiting rural health units in Negros Oriental often travel long distances and arrive before dawn to secure a place in line, only to wait several hours for consultations that could have been scheduled, redirected, or handled by a nurse. Health workers, in turn, have little information about who is coming each day and cannot easily prioritize urgent cases before patients arrive. This project developed and piloted Telekonsulta Queue, an SMS-based pre-triage and queueing system designed to work on basic phones without mobile data.

Patients text a short keyword to a hotline and answer a series of simple questions about their main complaint, symptom duration, and warning signs such as difficulty breathing, high fever in children, or bleeding during pregnancy. A rule engine developed with the provincial health office classifies each request as urgent, same-day, or schedulable, sends an estimated arrival time, and alerts the nurse on duty about urgent cases. The rules draw on Department of Health integrated management guidelines and on earlier work on dengue surveillance and the telemedicine readiness of barangay health workers. Health workers manage the queue through a lightweight web dashboard that also runs on a tablet.

The system was piloted for twelve weeks in three rural health units serving a combined population of about 96,000 people. Of 4,318 requests received, 11 percent were classified as urgent, and nurse review agreed with the urgent classification in 92 percent of cases. Median waiting time at the facility dropped from 3 hours 10 minutes to 1 hour 25 minutes, and the share of patients arriving before 6 a.m. fell by more than half. Satisfaction surveys with 410 patients were strongly positive, especially among older adults and mothers with young children.

Challenges included patients who could not read Filipino or English well, which prompted the addition of Cebuano prompts, and occasional SMS delays. The study discusses how SMS triage can complement rather than replace in-person assessment, and outlines the safeguards needed before scaling to other provinces.`,
  },
]
