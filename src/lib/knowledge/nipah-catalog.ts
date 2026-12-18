import type {
  DatasetCategory,
  DatasetVerificationStatus,
  PublicationCategory,
} from "@/types/database";

export interface KnowledgeArticle {
  key: string;
  title: string;
  sourceOrg: string;
  publicationDate: string;
  sourceUrl: string;
  summary: string;
  category: PublicationCategory;
  lastReviewedDate: string;
}

export interface KnowledgeSection {
  id: string;
  title: string;
  body: string[];
  bulletPoints?: string[];
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface ReferenceDatasetRecord {
  key: string;
  datasetName: string;
  publishingOrg: string;
  category: DatasetCategory;
  description: string;
  publicationDate: string;
  version: string;
  citation: string;
  licence: string;
  sourceReference: string;
  verificationStatus: DatasetVerificationStatus;
  lastUpdatedDate: string;
}

export const KNOWLEDGE_SECTIONS: KnowledgeSection[] = [
  {
    id: "introduction",
    title: "Introduction",
    body: [
      "Nipah virus (NiV) is a zoonotic paramyxovirus (genus Henipavirus) recognized by the World Health Organization (WHO) and national public health agencies as a high-consequence pathogen requiring vigilant surveillance, rapid case detection, and strict infection prevention and control.",
      "BioScope organizes published, non-sensitive public health literature, historical aggregate outbreak counts, and educational anatomy references for authorised researchers and public health analysts.",
    ],
  },
  {
    id: "historical-background",
    title: "Historical Background",
    body: [
      "Nipah virus was first identified during a 1998–1999 outbreak among pig farmers in Malaysia, with subsequent spread to Singapore. Since 2001, nearly annual seasonal outbreaks have been documented in Bangladesh, alongside periodic outbreaks in India (including West Bengal and Kerala) and a localized outbreak documented in the Philippines in 2014.",
    ],
    bulletPoints: [
      "1998–1999 (Malaysia and Singapore): First recognized human outbreak associated with infected pigs.",
      "2001–Present (Bangladesh): Recurrent seasonal outbreaks frequently linked to raw date palm sap consumption.",
      "2001, 2007, 2018–Present (India): Periodic localized outbreaks documented by MoHFW / NCDC / ICMR in West Bengal and Kerala.",
      "2014 (Philippines): Localized outbreak reported in WHO public health summaries.",
    ],
  },
  {
    id: "public-health-significance",
    title: "Public Health Significance",
    body: [
      "According to WHO public health fact sheets, Nipah virus infection ranges from asymptomatic infection to acute respiratory illness and fatal encephalitis. Published case fatality estimates range between 40% and 75%, varying by local epidemiological surveillance capacity and clinical management.",
      "Because no specific licensed antiviral drugs or vaccines are currently approved for general human use, public health readiness depends on surveillance, contact tracing, laboratory confirmation, and infection prevention.",
    ],
  },
  {
    id: "general-transmission",
    title: "General Transmission Information",
    body: [
      "Fruit bats of the family Pteropodidae (genus Pteropus, commonly known as flying foxes) are the natural reservoir hosts for Nipah virus.",
    ],
    bulletPoints: [
      "Animal-to-human direct contact: Exposure to infected animals (such as bats or pigs) or their body fluids.",
      "Foodborne exposure: Consumption of raw date palm sap or fruit contaminated by saliva or urine from infected fruit bats.",
      "Person-to-person transmission: Close, prolonged contact with an infected person, documented particularly among household caregivers and healthcare workers.",
    ],
  },
  {
    id: "surveillance-findings",
    title: "Published Surveillance Findings",
    body: [
      "National surveillance in India is coordinated through the Integrated Disease Surveillance Programme (IDSP) and the National Centre for Disease Control (NCDC), supported by laboratory confirmation at ICMR-National Institute of Virology (NIV) Pune.",
      "Published outbreak responses emphasize 21-day active monitoring of close contacts, standardized suspected/confirmed case definitions, and strict hospital isolation protocols.",
    ],
  },
  {
    id: "prevention-guidance",
    title: "Prevention and Public Health Guidance",
    body: [
      "Authoritative WHO, CDC, and NCDC guidance focuses on breaking exposure chains rather than clinical intervention recommendations:",
    ],
    bulletPoints: [
      "Protecting date palm sap collection vessels from bat access (e.g., bamboo skirts) and boiling freshly collected sap.",
      "Washing and peeling fruits thoroughly and discarding any fruit showing signs of bat bites.",
      "Avoiding contact with sick animals or bat roosting sites in endemic regions.",
      "Applying standard, contact, and droplet precautions with appropriate PPE in healthcare and caregiving settings.",
    ],
  },
];

export const VERIFIED_NIPAH_PUBLICATIONS: KnowledgeArticle[] = [
  {
    key: "who-nipah-fact-sheet",
    title: "Nipah virus — Fact sheet",
    sourceOrg: "World Health Organization (WHO)",
    publicationDate: "Unavailable (check live WHO revision date)",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
    summary:
      "Authoritative global overview covering natural Pteropodidae bat reservoirs, Malaysia/Singapore, Bangladesh, India, and Philippines outbreak history, clinical signs, 40%–75% case fatality range, and WHO prevention guidance.",
    category: "overview",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "who-nipah-health-topic",
    title: "Nipah virus — Health topic overview",
    sourceOrg: "World Health Organization (WHO)",
    publicationDate: "Unavailable",
    sourceUrl: "https://www.who.int/health-topics/nipah-virus",
    summary:
      "Central WHO technical portal aggregating Nipah virus situational overview, One Health context, and global preparedness resources.",
    category: "overview",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "who-don-2023-india",
    title: "Nipah virus disease — India (Disease Outbreak News 2023-DON490)",
    sourceOrg: "World Health Organization (WHO)",
    publicationDate: "2023",
    sourceUrl:
      "https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490",
    summary:
      "Published WHO Disease Outbreak News report summarizing aggregate epidemiological updates, contact tracing, and public health response measures for the 2023 Nipah virus event in Kerala, India.",
    category: "surveillance",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "cdc-about-nipah",
    title: "About Nipah Virus",
    sourceOrg: "U.S. Centers for Disease Control and Prevention (CDC)",
    publicationDate: "Unavailable (check CDC page update date)",
    sourceUrl: "https://www.cdc.gov/nipah-virus/about/index.html",
    summary:
      "Public health summary describing zoonotic transmission pathways via Pteropus fruit bats, contaminated date palm sap, pigs, and close person-to-person caregiving contact.",
    category: "transmission",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "cdc-hcp-clinical-overview",
    title: "Clinical Overview of Nipah Virus",
    sourceOrg: "U.S. Centers for Disease Control and Prevention (CDC)",
    publicationDate: "Unavailable (check CDC page update date)",
    sourceUrl:
      "https://www.cdc.gov/nipah-virus/hcp/clinical-overview/index.html",
    summary:
      "Published clinical overview for health professionals summarizing incubation, respiratory and encephalitic syndromes, supportive management context, and infection control precautions.",
    category: "clinical_guidance",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "ncdc-india-portal",
    title: "National Centre for Disease Control (NCDC) — Zoonotic & IDSP Portal",
    sourceOrg: "National Centre for Disease Control (MoHFW, India)",
    publicationDate: "Unavailable",
    sourceUrl: "https://ncdc.mohfw.gov.in/",
    summary:
      "Official portal for India's Integrated Disease Surveillance Programme (IDSP), CD-Alerts, Nipah Virus Disease case definitions, and 21-day contact tracing guidelines.",
    category: "prevention",
    lastReviewedDate: "2026-12-18",
  },
  {
    key: "icmr-niv-pune",
    title: "ICMR-National Institute of Virology (NIV) — Reference Portal",
    sourceOrg: "Indian Council of Medical Research (ICMR / NIV Pune)",
    publicationDate: "Unavailable",
    sourceUrl: "https://niv.icmr.gov.in/",
    summary:
      "India's national high-containment reference laboratory resource for Nipah virus diagnostic confirmation (RT-PCR, ELISA) and published bat reservoir surveillance studies.",
    category: "published_literature",
    lastReviewedDate: "2026-12-18",
  },
];

export const NIPAH_FAQS: FaqEntry[] = [
  {
    question: "Does BioScope accept patient records or genomic sequences?",
    answer:
      "No. BioScope strictly accepts published, aggregate, non-patient public health counts and educational references. Patient-identifiable records and raw genetic/mutation sequences are blocked.",
  },
  {
    question: "Why do some publication dates say 'Unavailable'?",
    answer:
      "BioScope displays only metadata directly verified from authoritative sources rather than inventing dates or version numbers. Always consult the original source link for the latest revision banner.",
  },
  {
    question: "Does BioScope forecast Nipah outbreaks or clinical outcomes?",
    answer:
      "No. BioScope is a research organization, historical aggregate visualization, and educational anatomy platform. It does not perform outbreak spread forecasting or individual treatment selection.",
  },
];

export const NIPAH_GLOSSARY: GlossaryTerm[] = [
  {
    term: "Henipavirus",
    definition:
      "A genus of negative-sense single-stranded RNA viruses in the family Paramyxoviridae, which includes Nipah virus and Hendra virus.",
  },
  {
    term: "Pteropodidae (Flying Foxes)",
    definition:
      "Old World fruit bats belonging to the family Pteropodidae (genus Pteropus) recognized as the natural wildlife reservoir of Nipah virus.",
  },
  {
    term: "Acute Encephalitis",
    definition:
      "Rapid-onset inflammation of brain parenchyma that is a severe clinical manifestation documented in Nipah virus outbreaks.",
  },
  {
    term: "IDSP",
    definition:
      "Integrated Disease Surveillance Programme coordinated by NCDC under India's Ministry of Health and Family Welfare.",
  },
  {
    term: "Aggregate Surveillance Record",
    definition:
      "Non-identifiable summary count (cases, recoveries, deaths) grouped by reporting period and region from published public health bulletins.",
  },
];

export const REFERENCE_DATASET_CATALOG: ReferenceDatasetRecord[] = [
  {
    key: "ref-who-fact-sheet",
    datasetName: "WHO Nipah Virus Public Health Fact Sheet",
    publishingOrg: "World Health Organization (WHO)",
    category: "published_literature",
    description:
      "Global public health summary covering outbreak history, reservoir hosts, clinical severity ranges, and prevention measures.",
    publicationDate: "Unavailable",
    version: "Live web reference",
    citation:
      "World Health Organization. Nipah virus Fact Sheet. https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
    licence: "Check WHO terms of use",
    sourceReference:
      "https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
    verificationStatus: "verified_source",
    lastUpdatedDate: "2026-12-18",
  },
  {
    key: "ref-who-don-2023",
    datasetName: "WHO Disease Outbreak News — Nipah Virus Disease India (2023-DON490)",
    publishingOrg: "World Health Organization (WHO)",
    category: "historical_public_health",
    description:
      "Published situational report documenting the 2023 Kerala aggregate case summary and containment response.",
    publicationDate: "2023",
    version: "2023-DON490",
    citation:
      "World Health Organization. Disease Outbreak News: Nipah virus disease - India (2023-DON490). https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490",
    licence: "Check WHO terms of use",
    sourceReference:
      "https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490",
    verificationStatus: "verified_source",
    lastUpdatedDate: "2026-12-18",
  },
  {
    key: "ref-cdc-about-clinical",
    datasetName: "CDC Nipah Virus Overview & Clinical Guidance",
    publishingOrg: "U.S. Centers for Disease Control and Prevention (CDC)",
    category: "published_literature",
    description:
      "Public health and healthcare professional overview of Nipah transmission pathways and infection control precautions.",
    publicationDate: "Unavailable",
    version: "Live web reference",
    citation:
      "U.S. CDC. About Nipah Virus & Clinical Overview. https://www.cdc.gov/nipah-virus/about/index.html",
    licence: "Public domain / check CDC notice",
    sourceReference: "https://www.cdc.gov/nipah-virus/about/index.html",
    verificationStatus: "verified_source",
    lastUpdatedDate: "2026-12-18",
  },
  {
    key: "ref-ncdc-idsp",
    datasetName: "NCDC / IDSP Nipah Virus Disease Surveillance Guidance",
    publishingOrg: "National Centre for Disease Control (MoHFW, India)",
    category: "aggregate_surveillance",
    description:
      "External public health authority portal for Indian Nipah surveillance guidelines, case definitions, and contact monitoring protocols. Not directly integrated via API.",
    publicationDate: "Unavailable",
    version: "Unavailable",
    citation:
      "National Centre for Disease Control (MoHFW, India). https://ncdc.mohfw.gov.in/",
    licence: "Unavailable",
    sourceReference: "https://ncdc.mohfw.gov.in/",
    verificationStatus: "available_reference",
    lastUpdatedDate: "2026-12-18",
  },
  {
    key: "ref-icmr-niv",
    datasetName: "ICMR-NIV Pune Virological Research Reference",
    publishingOrg: "Indian Council of Medical Research (ICMR / NIV)",
    category: "evaluation_summary",
    description:
      "Reference portal for Indian Nipah laboratory surveillance and diagnostic research outputs. Aggregate metrics must be imported explicitly per study.",
    publicationDate: "Unavailable",
    version: "Unavailable",
    citation: "ICMR-National Institute of Virology. https://niv.icmr.gov.in/",
    licence: "Unavailable",
    sourceReference: "https://niv.icmr.gov.in/",
    verificationStatus: "missing_information",
    lastUpdatedDate: "2026-12-18",
  },
];
