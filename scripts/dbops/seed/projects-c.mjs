// Seeded dev projects, part C.
export const projectsC = [
  {
    key: "P17", owner: "paolo", institution: "Polytechnic University of the Philippines", campus: "Main",
    title: "Barangay Tulong: A Participatory Budgeting Platform for Barangay Councils",
    topics: ["Public Safety & Governance", "Smart Cities & IoT", "Business & Finance"], dateStarted: "2025-03", dateEnded: "2026-02",
    contributors: ["Paolo Araneta", "Kyle Bryan Esguerra", "Janine Faith Robles"],
    links: ["https://github.com/barangay-tulong/platform", "https://barangaytulong.pages.dev", "https://pup.edu.ph/research/repository/2026-ccis-0042"],
    demos: ["p17-dashboard"],
    refs: ["P13"],
    abstract: `Barangays receive a share of national taxes and are required to prepare annual budgets with community participation, but in practice residents rarely see how proposals are chosen or how funds are spent. Barangay assemblies are poorly attended, and information about approved projects is usually posted on paper at the barangay hall. This project designed, built, and piloted Barangay Tulong, a web and SMS platform that lets residents propose, discuss, and vote on community projects, and lets councils publish budget allocations and implementation progress in plain language.

The platform was designed with residents, council members, and barangay treasurers in two barangays in Sta. Mesa, Manila, through a series of workshops. Residents can submit proposals with photos, see a simple estimate of cost from a library of common projects, and vote using a verified mobile number. Councils can group similar proposals, explain why some cannot be funded, and publish the final allocation by sector. A progress view shows each funded project with milestones and photos, and residents without smartphones can receive summaries and vote by SMS. Design choices were informed by research on community-based governance and on financial behavior in informal livelihoods.

During a three-month pilot covering one budget cycle, 1,284 residents registered, 211 proposals were submitted, and 3,950 votes were cast, compared with about 120 attendees at the previous year's barangay assembly. Drainage repair, streetlights, and day care improvements received the most support, and both councils funded the top-ranked proposals within their legal mandates. A survey of 302 residents found that 78 percent felt better informed about the barangay budget than in the previous year, and council members reported fewer complaints about unexplained spending.

The study identifies risks, including vote manipulation, digital exclusion of older residents, and the burden on barangay staff who must keep information current. It recommends identity verification through existing barangay records, regular offline assemblies alongside the platform, and support from city governments for training and hosting. The platform source code and workshop materials are released under an open license.`,
  },
  {
    key: "P18", owner: "angelica", institution: "Benguet State University", campus: "Main",
    title: "Telemedicine Readiness of Barangay Health Workers in Upland Ifugao Municipalities",
    topics: ["Health & Medicine", "Education & Learning"], dateStarted: "2024-01", dateEnded: "2024-12",
    contributors: ["Angelica Rose Castillo", "Shirley Dulnuan", "Mark Joseph Bahatan"],
    links: ["https://bsu.edu.ph/research/repository/2024-nur-0087", "https://github.com/bsu-public-health/bhw-readiness-survey"],
    demos: [],
    abstract: `Barangay health workers are often the first and only health contact for families in upland communities, where the nearest rural health unit may be hours away by foot or motorcycle. Telemedicine programs promise to connect these communities with physicians, but their success depends on whether health workers have the connectivity, devices, skills, and confidence to use them. This study assessed the telemedicine readiness of barangay health workers in four upland municipalities of Ifugao and identified the training and support they need.

A cross-sectional survey was administered to 238 barangay health workers using a readiness instrument adapted from established eHealth frameworks and validated for local use, covering technology access, digital skills, attitudes, organizational support, and perceived usefulness. Mobile signal strength was measured at 64 barangay health stations, and focus group discussions were held with 40 health workers and 8 municipal health officers. The questionnaire and discussions were conducted in Ilocano, Tuwali, and Filipino where appropriate.

Overall readiness was moderate. Most health workers owned a smartphone and used messaging applications daily, but only 31 percent had ever participated in a video consultation, and fewer than a quarter had received any formal training on digital health tools. Usable mobile data signal was available at 58 percent of the health stations, with the weakest coverage in the most remote barangays where telemedicine would be most valuable. Attitudes were strongly positive, but health workers worried about being blamed for mistakes, about the cost of mobile data, and about protecting patient privacy on personal phones.

Readiness scores were significantly associated with prior training, age, and the presence of a supportive municipal health officer. Based on these findings, the study proposes a tiered training program combining short in-person workshops with peer mentoring, a monthly data allowance, shared devices at health stations, and simple consultation protocols that clarify the responsibilities of health workers and physicians. It also recommends offline-capable tools and SMS fallbacks for areas without stable data coverage.`,
  },
  {
    key: "P19", owner: "joshua", institution: "Technological Institute of the Philippines", campus: "Quezon City",
    title: "Matching First-Year Engineering Students with Peer Tutors Using Learning Analytics",
    topics: ["Education & Learning", "AI & Data Science"], dateStarted: "2025-06", dateEnded: "2026-04",
    contributors: ["Joshua Dela Cruz", "Erika Mae Castro", "Lance Adrian Bernardo"],
    links: ["https://github.com/tipqc-learning-analytics/peer-match", "https://tip.edu.ph/research/theses/2026-cpe-0011"],
    demos: [],
    refs: ["P04", "P15"],
    abstract: `First-year engineering students face a steep transition in mathematics and physics, and many of those who fail early courses eventually shift out of their programs. Peer tutoring is one of the most effective and affordable forms of support, but at large institutions tutoring programs often rely on students signing up on their own, which means those who need help most rarely receive it, and pairings are made by schedule alone. This study developed and evaluated a peer tutor matching system that uses learning analytics to identify students who may benefit from tutoring and to pair them with suitable tutors.

The system draws on data already available in the institute's learning management system, including quiz scores, assignment submission patterns, and attendance, used with student consent and approval from the data privacy officer. A risk model trained on three previous cohorts identifies students likely to struggle in calculus and physics by the fifth week of the term. A matching algorithm then pairs each student with a trained upper-year tutor, considering the specific topics where the student is struggling, the tutor's strengths, schedules, preferred language, and a balance of tutor workload. The design was informed by research on culturally relevant learning tools and on how learners recover after disruptions.

The system was evaluated over one semester with 640 first-year students, using a randomized design in which half of the identified students received proactive matching and half had access to the usual sign-up program. Among identified students, those who were proactively matched attended an average of 7.4 tutoring sessions compared with 2.1 in the comparison group, and their pass rate in calculus was 14 percentage points higher. Tutors rated topic-based matches as more productive than schedule-only matches.

Interviews with students revealed that being invited personally reduced the stigma of seeking help. The study discusses ethical concerns about labeling students as at risk, and recommends that predictions be shared only with tutoring coordinators and that students can always decline. The matching code and anonymized evaluation data are shared for other institutions.`,
  },
  {
    key: "P20", owner: "jerome", institution: "Ateneo de Davao University",
    title: "Low-Cost IoT Monitoring of Cacao Bean Fermentation for Davao Smallholder Cooperatives",
    topics: ["Agriculture & Food", "Smart Cities & IoT", "Business & Finance"], dateStarted: "2024-01", dateEnded: "2024-12",
    contributors: ["Jerome Paul Navarro", "Kaye Anne Palma", "Joel Ian Saavedra"],
    links: ["https://github.com/addu-iot-lab/cacao-ferment-monitor", "https://addu.edu.ph/research/repository/2024-ece-0063"],
    demos: [],
    abstract: `Davao Region produces most of the country's cacao, and growing demand from local and international craft chocolate makers has created opportunities for smallholder farmers to earn premium prices for well-fermented beans. Fermentation is a critical step that determines flavor quality, but it is usually managed by experience alone, and inconsistent temperature, turning, and duration often lead to beans that are rejected or sold at a discount. This project developed and tested a low-cost monitoring system that helps cooperatives manage cacao fermentation more consistently.

The system consists of wireless probes that measure temperature at several depths in wooden fermentation boxes, along with ambient temperature and humidity sensors. Probes are built from food-safe stainless steel housings and inexpensive microcontrollers, and readings are sent over a local radio network to a gateway that works without internet access and syncs to a cloud dashboard when a signal is available. The dashboard and SMS alerts tell caretakers when beans should be turned and when fermentation appears complete, based on temperature profiles established with a cacao quality specialist.

The system was deployed at three cooperatives in Davao City and Davao del Sur over two harvest seasons, covering 74 fermentation batches. Temperature profiles from monitored batches were more consistent, with peak temperatures reaching the target range in 89 percent of batches compared with 61 percent of unmonitored batches in the previous season. Cut tests by an independent buyer showed that the share of well-fermented beans increased from 58 to 79 percent, and the proportion of slaty or under-fermented beans fell by more than half. Cooperatives reported selling a larger share of their beans at premium prices.

Caretakers found the alerts helpful, although they asked for simpler displays and local language messages. The study estimates that the system could pay for itself within one season for a cooperative fermenting at least two tonnes of wet beans, and discusses maintenance needs such as probe cleaning and battery replacement. Hardware designs and firmware are openly released for other cacao and coffee processors.`,
  },
  {
    key: "P21", owner: "diego", institution: "West Visayas State University", campus: "Main",
    title: "Household Waste Segregation Compliance and Its Drivers in Iloilo City Barangays",
    topics: ["Environment & Sustainability", "Public Safety & Governance"], dateStarted: "2024-03", dateEnded: "2025-01",
    contributors: ["Diego Cruz"],
    links: ["https://wvsu.edu.ph/research/repository/2025-env-0071", "https://github.com/wvsu-env-sci/iloilo-segregation-audit"],
    demos: [],
    abstract: `The Ecological Solid Waste Management Act of 2000 requires households to segregate waste at source, and barangays are responsible for enforcing segregation and maintaining materials recovery facilities. More than two decades later, compliance remains low in many cities, and mixed waste continues to fill disposal sites and clog waterways. This study measured actual household segregation compliance in Iloilo City and examined the household, community, and governance factors that influence it.

Rather than relying only on self-reported behavior, the team conducted waste audits of 600 households in 20 barangays, inspecting set-out bags on collection days over four weeks to determine whether biodegradable, recyclable, and residual waste had been separated. Household surveys measured knowledge, attitudes, perceived social norms, and convenience factors, and interviews with barangay officials and collectors documented enforcement practices, schedules, and the condition of materials recovery facilities. The study was conducted with the cooperation of the city environment and natural resources office.

Only 34 percent of audited households consistently segregated their waste, although 81 percent said in the survey that they did. Compliance was significantly higher in barangays where collectors refused to accept mixed waste, where separate collection days were followed reliably, and where materials recovery facilities were functioning. Perceived neighbor behavior was the strongest household-level predictor: residents who believed most of their neighbors segregated were far more likely to do so themselves. Lack of space, confusion about which items are recyclable, and the belief that collectors mix waste anyway were the most common reasons given for not segregating.

The study recommends consistent no-segregation-no-collection policies paired with reliable schedules, clear and visual guides for common household items, community feedback on segregation rates, and investment in functioning materials recovery facilities. It also suggests that barangays work with informal waste collectors, who already recover recyclables, rather than competing with them. The audit protocol is shared so that other local governments can measure compliance directly.`,
  },
  {
    key: "P22", owner: "paolo", institution: "Polytechnic University of the Philippines", campus: "Main",
    title: "Kumusta Ka: Piloting a Filipino Mental Health Support Chatbot for College Students",
    topics: ["Health & Medicine", "AI & Data Science", "Education & Learning"], dateStarted: "2025-04", dateEnded: "2026-03",
    contributors: ["Paolo Araneta", "Shane Ashley Bautista", "Vince Harold Agustin"],
    links: ["https://github.com/kumusta-ka/chatbot", "https://github.com/kumusta-ka/safety-evaluation", "https://pup.edu.ph/research/repository/2026-ccis-0057"],
    demos: [],
    refs: ["P08", "P10"],
    abstract: `Mental health concerns among Filipino college students have grown in recent years, but many students do not seek help because of stigma, cost, long waiting lists at guidance offices, or uncertainty about whether their concerns are serious enough. Conversational agents can offer immediate, private, and low-pressure support, yet most available tools are designed for English speakers and may not handle Filipino expressions of distress or connect users to local services. This project developed and piloted Kumusta Ka, a chatbot that provides psychoeducation, guided coping exercises, and referral to campus and national mental health services in Filipino and English.

The chatbot was designed with the university's guidance and counseling office and two licensed psychologists. Conversations follow scripted flows grounded in cognitive behavioral techniques and psychological first aid, while a language model classifies free-text messages to route users to the most relevant flow. Building on research in code-switched language processing and SMS-based triage, the team created a safety layer that detects messages suggesting risk of self-harm in Filipino, English, and Taglish and immediately provides crisis hotline information and an option to alert a counselor. The safety classifier was evaluated on a set of messages written by counselors to reflect how students actually express distress.

The safety classifier detected 96 percent of high-risk test messages with a false alarm rate of 7 percent, and every flagged message in the pilot was reviewed by a counselor. During an eight-week pilot with 412 consenting students, users had a median of six conversations, most often about academic stress, sleep, and family pressure. Students who used the chatbot at least weekly showed a small but significant reduction in perceived stress scores, and 68 percent said they were more willing to approach the guidance office afterward. Forty-one students were referred to counselors through the app.

The study emphasizes that the chatbot is not a substitute for professional care, discusses data protection measures and the limits of automated risk detection, and recommends human oversight, regular safety audits, and clear escalation procedures before wider deployment.`,
  },
  {
    key: "P23", owner: "paolo", institution: "Polytechnic University of the Philippines", campus: "Main",
    title: "Predicting Ferry Delays and Cancellations on the Batangas–Calapan Route",
    topics: ["Smart Cities & IoT", "AI & Data Science", "Public Safety & Governance"], dateStarted: "2025-06", dateEnded: "2026-05",
    contributors: ["Paolo Araneta", "Kyle Bryan Esguerra", "Trisha Mae Valdez"],
    links: ["https://github.com/pup-mobility-lab/ferry-delay-forecast", "https://ferrywatch.pages.dev", "https://pup.edu.ph/research/repository/2026-ccis-0063"],
    demos: [],
    refs: ["P01", "P05", "P11"],
    abstract: `The Batangas to Calapan route is one of the busiest roll-on roll-off ferry corridors in the country, carrying passengers, private vehicles, and cargo trucks between Luzon and Mindoro. Delays and trip cancellations caused by weather, port congestion, and vessel scheduling are common, and when sailings are suspended, thousands of travelers and trucks can be stranded at the port for many hours with little information. This project developed a system that predicts delays and cancellations several hours to two days ahead and communicates the forecasts to travelers and port operators.

The team assembled two years of departure and arrival records for the route from published schedules and port advisories, matched with weather forecasts and observations, sea state data, tropical cyclone wind signals, holiday calendars, and daily counts of vehicles queuing at the port. Several models were compared for predicting whether a scheduled trip would depart more than one hour late or be cancelled. The approach to sensor data and public alerts was informed by earlier work on community flood warnings, vehicle emissions monitoring, and evacuation planning, especially regarding how warnings should be worded and when they should be issued.

A gradient-boosted model performed best, correctly identifying 84 percent of cancellations at least twelve hours in advance with a false alarm rate considered acceptable by port personnel, and predicting delay duration within 35 minutes on average. Wind signals and significant wave height dominated cancellation predictions, while queue length and holiday periods were the strongest predictors of ordinary delays. A public web page and SMS subscription service displayed the forecasts during a two-month trial, and a survey of 520 travelers found that 63 percent adjusted their travel plans at least once based on the forecasts.

Port operators found the queue predictions useful for planning staffing and holding areas. The study discusses risks of travelers ignoring official advisories in favor of model forecasts, and recommends that predictions always be shown alongside official coast guard advisories. Data collection scripts and model code are released for adaptation to other ferry routes.`,
  },
  {
    key: "P24", owner: "johncarlo", institution: "Cebu Technological University", campus: "Main",
    title: "Typhoon-Resilient Engineered Bamboo Housing Prototype for Coastal Eastern Samar",
    topics: ["Environment & Sustainability", "Public Safety & Governance"], dateStarted: "2025-01", dateEnded: "2026-01",
    contributors: ["John Carlo Aquino", "Ian Kristoffer Pepito", "Rose Ann Lapitan"],
    links: ["https://github.com/ctu-civil-eng/bamboo-house-prototype", "https://repository.ctu.edu.ph/handle/ctu-coe/2026-ce-0021"],
    demos: [],
    abstract: `Coastal communities in Eastern Samar are among the most exposed in the country to strong typhoons, and many families live in light-material houses that are destroyed or badly damaged during major storms. Reinforced concrete houses are often unaffordable and have a large carbon footprint, while traditional bamboo houses, though inexpensive and locally sourced, are vulnerable to wind uplift, rot, and insect damage. This project designed, built, and tested a prototype house using treated and engineered bamboo that aims to combine affordability, low environmental impact, and resistance to typhoon-force winds.

The design uses bamboo treated with a borax and boric acid solution to prevent insect attack, laminated bamboo for main posts and beams, and woven bamboo wall panels covered with cement plaster. Connections were designed with bolted steel plates and straps to create a continuous load path from the roof to the foundation, and the roof uses a hip shape with a low pitch and minimal overhangs to reduce wind uplift. The team tested bamboo specimens and full-scale connection assemblies in the university's materials laboratory, and analyzed the house using wind loads specified in the National Structural Code of the Philippines for the highest wind zone.

Laboratory tests showed that the bolted connections failed at loads well above design requirements, with a safety factor of 2.3 against the design wind uplift. A full-scale prototype was constructed in a coastal barangay with the participation of local carpenters, taking 21 working days and costing about 38 percent less than a comparable concrete hollow block house. A life-cycle assessment estimated that the bamboo house has roughly 60 percent lower embodied carbon. Residents and carpenters who joined the construction found the techniques learnable, although they noted that sourcing treated bamboo remains difficult.

The study recommends establishing community bamboo treatment facilities, training programs for local builders, and inclusion of engineered bamboo designs in post-disaster shelter programs. The authors note that long-term durability in humid coastal conditions must still be monitored over several typhoon seasons.`,
  },
]
