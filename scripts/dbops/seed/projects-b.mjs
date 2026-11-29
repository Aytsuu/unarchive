// Seeded dev projects, part B.
export const projectsB = [
  {
    key: "P09", owner: "angelica", institution: "Benguet State University", campus: "Main",
    title: "Solar-Powered Cold Storage for Highland Vegetable Farmers in La Trinidad, Benguet",
    topics: ["Agriculture & Food", "Environment & Sustainability", "Business & Finance"], dateStarted: "2024-06", dateEnded: "2025-05",
    contributors: ["Angelica Rose Castillo", "Jayson Bayangan", "Mary Joy Pacio"],
    links: ["https://github.com/bsu-agri-engg/solar-cold-room", "https://bsu.edu.ph/research/repository/2025-ae-0219"],
    demos: ["p09-coldroom", "p09-app"],
    abstract: `Benguet supplies much of the highland vegetables sold in Metro Manila and other lowland markets, but a large share of the harvest spoils between the farm and the trading post. Small farmers usually sell immediately after harvest because they have no place to keep produce cool, which leaves them with little bargaining power when prices fall during peak supply. Conventional cold storage facilities exist but are expensive to use and depend on grid electricity that is unreliable in upland barangays. This project designed, built, and evaluated a solar-powered cold room for a farmers' association in La Trinidad.

The cold room uses insulated sandwich panels, a direct-current inverter compressor, and a 3.6-kilowatt solar array with battery storage sized for two cloudy days. Thermal loads were estimated from typical cabbage, carrot, and lettuce volumes and from local temperature and humidity records. A low-cost monitoring system logs temperature, humidity, door openings, and battery state, and sends alerts to the association's caretaker through a mobile application when conditions drift outside the target range.

Over a five-month operating period, the cold room held an average temperature of 4.3 degrees Celsius with relative humidity between 85 and 92 percent, and operated without grid power on all but three days. Storage trials showed that weight loss and visible spoilage of cabbage after seven days were reduced from 21 percent at ambient conditions to 6 percent in the cold room. Lettuce shelf life was extended from two to six days. Members stored produce during price dips on 38 occasions and sold an average of 17 percent higher when prices recovered.

A cost analysis estimated a payback period of 4.8 years under a modest per-crate storage fee, which members found acceptable, although the up-front cost still requires government or cooperative financing. The study recommends shared ownership models, careful scheduling of loading to avoid temperature spikes, and training for caretakers. Design drawings, bill of materials, and monitoring firmware are made available for other upland associations.`,
  },
  {
    key: "P10", owner: "jerome", institution: "Ateneo de Davao University",
    title: "Detecting Disinformation in Code-Switched Filipino-English Social Media Posts",
    topics: ["AI & Data Science", "Public Safety & Governance"], dateStarted: "2024-08", dateEnded: "2025-06",
    contributors: ["Jerome Paul Navarro", "Alyssa Marie Ong", "Christian Dave Lumanog"],
    links: ["https://github.com/addu-nlp/taglish-disinfo", "https://huggingface.co/datasets/addu-nlp/taglish-claims-2025"],
    demos: [],
    abstract: `Much of the political and health misinformation circulating on Philippine social media is written in Taglish, a fluid mix of Filipino and English that also borrows from regional languages. Most automated fact-checking and disinformation detection tools are trained on English or on standard Filipino, and they often fail on the short, informal, code-switched posts that spread most widely. This study built a labeled corpus of code-switched posts and evaluated models for flagging likely disinformation for human fact-checkers.

The team collected 18,400 public posts and comments from public pages and groups between 2022 and 2025, covering elections, vaccines, disaster relief, and online scams. With guidance from two professional fact-checking organizations, annotators labeled a subset of 6,200 posts as containing a verifiably false claim, a misleading claim, an opinion, or a neutral statement, achieving substantial inter-annotator agreement. Personal names of private individuals were removed before annotation, and only aggregate examples are reported.

Several approaches were compared: a bag-of-words baseline, multilingual transformer models, and a model further pretrained on a large unlabeled collection of Filipino and Taglish text. The further pretrained model performed best, with a macro F1 score of 0.76 on the four-way task and 0.84 when distinguishing false or misleading posts from the rest. Error analysis showed that sarcasm, rhetorical questions, and claims embedded in images remained difficult, and that performance dropped on posts written mainly in Cebuano, highlighting the need for more regional language data.

To explore practical use, the model was integrated into a triage interface that ranks incoming posts for review. In a two-week trial with five fact-checkers, the ranked queue helped them find check-worthy claims faster than chronological monitoring. The authors stress that the tool is meant to support, not replace, human judgment, and discuss risks including over-flagging legitimate criticism. The annotation guidelines and model are released for research use under a responsible use license.`,
  },
  {
    key: "P11", owner: "rafael", institution: "Mindanao State University", campus: "Iligan Institute of Technology",
    title: "Optimizing Earthquake Evacuation Routes for Public High Schools in Iligan City",
    topics: ["Public Safety & Governance", "Education & Learning"], dateStarted: "2024-07", dateEnded: "2025-04",
    contributors: ["Rafael Miguel Torres", "Hannah Grace Macarambon", "Noel Jr. Bacus"],
    links: ["https://github.com/msuiit-drrm/school-evac-sim", "https://iit.edu.ph/research/theses/2025-ce-0091"],
    demos: ["p11-routes"],
    abstract: `Public high schools in Iligan City sit near active fault systems and frequently serve more than two thousand learners on campuses that were expanded building by building over decades. Earthquake drills are held every quarter, but evacuation plans are usually drawn by hand and rarely tested for how long it actually takes for every classroom to reach a safe open area. Narrow stairways, covered walkways, and single gates can create dangerous bottlenecks. This project developed a method for analyzing and improving earthquake evacuation routes in public high schools, and applied it to four campuses.

The team surveyed building layouts, stairway widths, doors, and open spaces, and recorded class schedules to estimate occupancy at different times of day. An agent-based pedestrian simulation was built and calibrated using video recordings of actual drills, from which walking speeds, delays at doors, and grouping behavior were measured. Structural screening of buildings, done with the city engineering office, identified areas that should be avoided after strong shaking, such as walkways next to older two-storey buildings.

Under the existing plans, simulated total evacuation times ranged from 6.2 to 11.4 minutes, and in three schools more than a quarter of learners passed through a single stairway or gate. By reassigning classrooms to alternative exits, opening a second gate, and designating additional assembly areas, the optimized plans reduced total evacuation time by 27 to 41 percent and eliminated the worst bottlenecks. A follow-up drill at one school using the new plan matched the simulated improvement within 10 percent.

The study also produced simple printed maps for each classroom and a short training guide for teachers who act as floor marshals. School disaster risk reduction coordinators found the visual simulations useful for convincing administrators to fund minor changes such as additional gates and signage. The authors recommend that the Department of Education adopt simulation-based review of evacuation plans for large campuses in high hazard areas.`,
  },
  {
    key: "P12", owner: "diego", institution: "Silliman University",
    title: "Estimating Mangrove Carbon Stocks in Bais Bay Using Drone Imagery and Deep Learning",
    topics: ["Environment & Sustainability", "AI & Data Science"], dateStarted: "2025-02", dateEnded: "2026-01",
    contributors: ["Diego Cruz", "Princess Mae Villaflores", "Ralph Lawrence Teves"],
    links: ["https://github.com/su-marine-lab/bais-mangrove-carbon", "https://su-repository.silliman.edu/handle/su/2026-ms-0033", "https://data.silliman.edu/datasets/bais-bay-orthomosaic-2025"],
    demos: ["p12-aerial", "p12-gis"],
    refs: ["P02", "P06"],
    abstract: `Mangrove forests store large amounts of carbon in their biomass and soils and protect coastal communities from storm surge, which makes them central to blue carbon conservation and financing efforts. In the Philippines, however, carbon stock estimates for specific mangrove areas are often based on general values from the literature, because detailed field inventories are slow and expensive. This study tested whether drone imagery combined with deep learning can produce reliable, low-cost estimates of above-ground mangrove carbon in Bais Bay, Negros Oriental.

The team flew a consumer drone with a multispectral sensor over 410 hectares of mangroves and adjacent mudflats, producing high resolution orthomosaics and canopy height models. Field crews established 48 plots in which every tree was identified to species and measured for diameter and height, and above-ground biomass was calculated using species-specific allometric equations. A segmentation model, adapted from convolutional approaches used for crop disease detection, was trained to map mangrove canopy and distinguish the dominant species groups, and a regression model related canopy height and structure to the field-measured biomass.

The segmentation model mapped mangrove cover with an overall accuracy of 93 percent and separated Rhizophora-dominated stands from Avicennia and Sonneratia stands with 84 percent accuracy. Predicted above-ground biomass agreed well with plot measurements, with a cross-validated error of about 18 percent, comparable to more expensive lidar-based methods reported elsewhere. The total above-ground carbon stock was estimated at roughly 38,000 tonnes, with the densest stands concentrated in older protected areas and the lowest values in recently planted sites on former fishponds.

The study discusses how the approach could support community-based mangrove management, monitoring of reforestation, and future blue carbon projects. It also notes sources of uncertainty, including soil carbon, which drones cannot measure, and the influence of tides on image acquisition. The processing workflow, trained models, and plot data are released to help other coastal research groups adopt the method.`,
  },
  {
    key: "P13", owner: "mark", institution: "Batangas State University", campus: "Main",
    title: "Microfinance Access and Repayment Behavior Among Women Fish Vendors in Batangas City",
    topics: ["Business & Finance", "Public Safety & Governance"], dateStarted: "2024-06", dateEnded: "2025-03",
    contributors: ["Mark Anthony Gonzales", "Jemaica Rose Ilagan", "Kathleen Mae Panganiban"],
    links: ["https://github.com/batstateu-cabe/fish-vendor-finance", "https://batstate-u.edu.ph/research/repository/2025-ba-0144"],
    demos: [],
    abstract: `Women fish vendors are a familiar part of Batangas City's public markets and coastal barangays, buying fish at dawn from landing sites and selling them through the day in markets, streets, and nearby communities. Their businesses depend on daily working capital, which many obtain from informal lenders charging very high interest. Microfinance institutions and cooperatives offer alternatives, but participation among fish vendors remains uneven. This study examined the factors that influence microfinance access among women fish vendors and how loan design affects their repayment behavior.

The research used a mixed-methods design. A survey of 214 women fish vendors in eight barangays and two public markets collected data on household characteristics, business income and expenses, sources of credit, and experiences with loans. The team also analyzed anonymized repayment records from a partner cooperative covering 1,086 loans, and conducted in-depth interviews with 20 vendors, 4 loan officers, and 2 market administrators. The study received approval from the university's ethics review committee, and all participants gave informed consent.

Only 38 percent of respondents had borrowed from a formal or semi-formal lender in the past year, while 61 percent relied at least partly on daily lending arrangements with effective annual interest rates exceeding 200 percent. Lack of documents, fear of group liability, and irregular income during the northeast monsoon were the most common reasons for not borrowing formally. Repayment records showed that weekly repayment schedules were associated with more late payments than biweekly schedules aligned with fishing cycles, and that loans with a short grace period after typhoons had significantly lower default rates.

Interviews revealed that vendors valued flexibility and quick release of funds above lower interest alone, and that many used loans to cover household emergencies. The study recommends seasonal repayment schedules, simplified documentary requirements, and partnerships between cooperatives and market administrators. It also suggests that local government livelihood programs coordinate with lenders so that assistance after disasters does not unintentionally push vendors back toward informal debt.`,
  },
  {
    key: "P14", owner: "mark", institution: "Batangas State University", campus: "Alangilan",
    title: "Smart Water Meters for Leak Detection in a Batangas City Water District Pilot Zone",
    topics: ["Smart Cities & IoT", "AI & Data Science"], dateStarted: "2025-03", dateEnded: "2026-03",
    contributors: ["Mark Anthony Gonzales", "Paul Vincent Macalintal", "Danica Joy Atienza"],
    links: ["https://github.com/batstateu-coe/smart-meter-leaks", "https://github.com/batstateu-coe/meter-gateway-firmware"],
    demos: [],
    refs: ["P01", "P20"],
    abstract: `Water districts in the Philippines lose a substantial share of treated water to leaks and unbilled consumption, and much of this non-revenue water comes from small, hidden leaks on service lines and inside households that go unnoticed for months. Meter readers visit only once a month, so a leak is typically discovered only when a customer complains about an unusually high bill. This project designed and piloted a smart metering system that detects likely leaks from hourly consumption patterns in a pilot zone of a Batangas City water district.

The team retrofitted 120 existing mechanical meters with low-cost pulse readers and long-range radio modules that send hourly readings to solar-powered gateways mounted on utility poles. The radio and power design drew on earlier low-cost sensor networks for flood monitoring and agricultural fermentation, adapted for underground meter boxes with poor signal conditions. Readings were stored in a time-series database and analyzed with two methods: a rule-based detector that flags continuous overnight flow, and an anomaly detection model trained on each household's normal weekly pattern.

Over six months, the network delivered 94.8 percent of expected hourly readings. The system flagged 47 accounts with suspected leaks, of which field inspections confirmed 39, including toilet flapper leaks, broken service pipes, and two illegal connections. The anomaly model detected leaks a median of 19 days earlier than the monthly billing cycle would have revealed them. Estimated water savings in the pilot zone were about 2,300 cubic meters over the period, and the district also identified a section of the distribution main with abnormal night flow.

Customer feedback was largely positive, especially after leak notifications helped households avoid high bills, though some customers raised privacy concerns about hourly data. The study proposes data retention limits and clear consent procedures. A cost-benefit analysis suggests that targeting smart meters to zones with high non-revenue water would allow the district to recover costs within three years.`,
  },
  {
    key: "P15", owner: "mina", institution: "Caraga State University", campus: "Main",
    title: "Learning Recovery After Typhoon Odette: A Mixed-Methods Study of Siargao Public Elementary Schools",
    topics: ["Education & Learning", "Public Safety & Governance"], dateStarted: "2025-01", dateEnded: "2025-12",
    contributors: ["Mina Santos", "Jolina Mae Gaviola", "Romnick Plaza"],
    links: ["https://carsu.edu.ph/research/repository/2025-educ-0158", "https://github.com/carsu-educ/siargao-learning-recovery"],
    demos: [],
    refs: ["P04", "P11"],
    abstract: `Typhoon Odette struck Siargao Island in December 2021, destroying or damaging most school buildings and disrupting learning for months on top of the earlier pandemic closures. While classrooms have since been rebuilt, teachers report that many learners have not fully recovered the reading and numeracy skills they lost. This study examined learning recovery in public elementary schools on Siargao and explored which school and community practices were associated with faster recovery.

The research combined quantitative analysis of assessment results with qualitative fieldwork. With permission from the schools division office, the team analyzed anonymized reading and numeracy assessment data for 3,940 learners in Grades 3 to 6 from 18 schools, comparing results before the typhoon with results collected each year afterward. Interviews and focus groups were conducted with 36 teachers, 12 school heads, and 48 parents, and classroom observations documented remedial reading sessions and the use of temporary learning spaces.

Average reading proficiency fell sharply after the typhoon and had recovered to about 82 percent of pre-typhoon levels by the 2024 to 2025 school year, with numeracy recovering more slowly. Schools that had restarted classes in temporary learning spaces within two months, organized structured remedial reading periods, and maintained regular contact with families through home visits recovered significantly faster. Learners whose families were displaced for long periods, and those in schools far from the main road, showed the largest remaining gaps. Teachers described exhaustion and their own losses as barriers to recovery that were rarely addressed.

The study draws on research about evacuation planning in schools and culturally grounded reading interventions to recommend a recovery framework covering rapid reopening, targeted remediation, teacher wellbeing, and community involvement. It also argues that disaster preparedness plans for schools should include learning continuity, not only physical safety. The findings are intended to inform the Department of Education's disaster response guidelines and the planning of local government units in typhoon-prone provinces.`,
  },
  {
    key: "P16", owner: "lea", institution: "Bicol University", campus: "Main",
    title: "Computer Vision Grading of Abaca Fiber for Small Traders in Albay",
    topics: ["Agriculture & Food", "AI & Data Science", "Business & Finance"], dateStarted: "2025-02", dateEnded: "2025-12",
    contributors: ["Lea Marie Ocampo", "Francis Nino Belgica", "Angela Brigette Marbella"],
    links: ["https://github.com/bu-cs-vision/abaca-grader", "https://bicol-u.edu.ph/research/repository/2025-cs-0207", "https://data.bicol-u.edu.ph/datasets/abaca-fiber-grades-2025"],
    demos: ["p16-rig", "p16-app"],
    refs: ["P02", "P20"],
    abstract: `The Philippines is the world's leading producer of abaca, and the Bicol region is one of its main sources. Fiber is sold according to official grades based on color, texture, and cleaning quality, and price differences between grades are large. Grading is done visually by licensed graders and traders, and farmers often feel that their fiber is graded lower than it deserves, especially when they sell through intermediaries in remote barangays. This project developed a computer vision system that provides consistent, explainable grade estimates for abaca fiber to support fairer transactions.

The team built a portable imaging rig with a fixed camera, ring lighting, and a color calibration card to photograph fiber bundles under consistent conditions. Working with licensed graders from the provincial fiber office, they collected and labeled 4,720 images of fiber samples spanning eight commercial grades. Each sample was graded independently by two licensed graders, and disagreements were resolved by a third. The modeling approach was adapted from earlier work on mobile disease detection in rice and quality monitoring in cacao fermentation, combining a lightweight convolutional network with hand-crafted color and texture features.

The final model predicted the exact grade for 81 percent of test samples and was within one adjacent grade for 97 percent, which is similar to the agreement observed between pairs of human graders. Color features contributed most to separating the higher grades, while texture features helped distinguish poorly stripped fiber. A tablet application displays the predicted grade along with the color and texture measurements that influenced it, so that farmers and traders can see why a sample received its estimate.

In a pilot with two farmer associations and three traders, participants reported that the tool made price discussions more transparent, although traders emphasized that it should remain advisory. The study discusses limitations including variation in natural lighting at buying stations and the need for periodic recalibration. It recommends further validation with the Philippine Fiber Industry Development Authority before any official use.`,
  },
]
