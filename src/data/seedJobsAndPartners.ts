import type { Job, TalentPartnerRecord } from "@/types";

export const DEMO_PARTNER_ID = "demo-partner-1";
export const PEER_PARTNER_A_ID = "demo-partner-2";
export const PEER_PARTNER_B_ID = "demo-partner-3";
export const PEER_PARTNER_C_ID = "demo-partner-4";
export const PEER_PARTNER_D_ID = "demo-partner-5";

export const TALENT_PARTNERS: TalentPartnerRecord[] = [
  {
    id: DEMO_PARTNER_ID,
    name: "Maya Lin",
    roleTitle: "Senior Talent Partner",
    email: "maya.lin@talentxo.demo",
    initials: "ML",
    region: "Bengaluru / APAC",
    isCurrentDemoPartner: true,
  },
  {
    id: PEER_PARTNER_A_ID,
    name: "Jordan Patel",
    roleTitle: "Principal Talent Partner",
    email: "jordan.patel@talentxo.demo",
    initials: "JP",
    region: "Mumbai / West",
    isCurrentDemoPartner: false,
  },
  {
    id: PEER_PARTNER_B_ID,
    name: "Samira Khan",
    roleTitle: "Senior Talent Partner",
    email: "samira.khan@talentxo.demo",
    initials: "SK",
    region: "Pune / Hyderabad",
    isCurrentDemoPartner: false,
  },
  {
    id: PEER_PARTNER_C_ID,
    name: "Rohan Kulkarni",
    roleTitle: "Executive Talent Partner",
    email: "rohan.kulkarni@talentxo.demo",
    initials: "RK",
    region: "Delhi NCR",
    isCurrentDemoPartner: false,
  },
  {
    id: PEER_PARTNER_D_ID,
    name: "Elena Brooks",
    roleTitle: "Technical Talent Partner",
    email: "elena.brooks@talentxo.demo",
    initials: "EB",
    region: "Remote APAC",
    isCurrentDemoPartner: false,
  },
];

export const PARTNER_DIRECTORY: Record<string, string> = Object.fromEntries(
  TALENT_PARTNERS.map((p) => [p.id, p.name]),
);

function hoursAgo(base: Date, hours: number): string {
  return new Date(base.getTime() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(base: Date, days: number): string {
  return hoursAgo(base, days * 24);
}

export function createSeedJobs(baseDate: Date): Job[] {
  return [
    {
      id: "job-razorpay-staff-platform",
      title: "Staff Platform Engineer",
      companyName: "Razorpay",
      companyIndustry: "Fintech & Payments (Engineering)",
      companySize: "2,500+ employees",
      companyBrandAccent: "bg-blue-50 text-blue-700 border-blue-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 7,
      experienceMaxYears: 11,
      experienceLabel: "7–11 yrs",
      employmentType: "Full-time",
      compensationRange: "₹55L – ₹72L",
      postedAt: daysAgo(baseDate, 10),
      status: "OPEN",
      priority: "Urgent",
      positionsCount: 2,
      urgencyNote: "Target shortlist within 10 days for core reliability charter.",
      overview:
        "Lead multi-region payments infrastructure, high-throughput Kubernetes orchestration, and zero-downtime service mesh reliability for core transaction processing.",
      responsibilities: [
        "Architect multi-region failover and active-active deployment pipelines for Tier-1 payment services.",
        "Define SLO frameworks, observability standards, and incident response automation across platform squads.",
        "Partner with principal product engineers on capacity modeling ahead of peak merchant traffic events.",
      ],
      requiredSkills: [
        "Kubernetes",
        "Go",
        "Distributed Systems",
        "Terraform",
        "AWS",
        "Observability",
      ],
      preferredSkills: [
        "Envoy / Service Mesh",
        "Kafka",
        "FinTech High-Availability",
      ],
      experienceExpectations:
        "7–11 years in production infrastructure or platform engineering, with at least 3 years owning multi-region reliability at high scale.",
      qualifications:
        "B.E./B.Tech in Computer Science or equivalent hands-on systems engineering background.",
      hiringNotes:
        "Hiring manager prioritizes engineers who have led large-scale traffic migrations or payment-grade SLA operations.",
      partnerInstructions:
        "Highlight production scale metrics (TPS, p99 latency, multi-region resilience) in the candidate dossier before submission.",
      matchingGuidance: {
        skills:
          "Strong hands-on depth in Kubernetes, Go, and AWS/Terraform alongside distributed reliability tooling.",
        experience:
          "Staff-level technical leadership (7–11 yrs) mentoring platform teams without stepping away from architecture.",
        industry:
          "Payments, high-volume fintech, cloud infrastructure, or high-concurrency consumer SaaS.",
        location:
          "Bengaluru-based or open to relocating for a 3-day/week hybrid schedule.",
      },
    },
    {
      id: "job-cred-principal-design",
      title: "Principal Product Designer",
      companyName: "CRED",
      companyIndustry: "Consumer Fintech (Product Management & Design)",
      companySize: "1,200+ employees",
      companyBrandAccent: "bg-slate-100 text-slate-800 border-slate-300",
      location: "Bengaluru",
      workMode: "Onsite",
      experienceMinYears: 8,
      experienceMaxYears: 12,
      experienceLabel: "8–12 yrs",
      employmentType: "Full-time",
      compensationRange: "₹52L – ₹68L",
      postedAt: daysAgo(baseDate, 11),
      status: "OPEN",
      priority: "High",
      positionsCount: 1,
      urgencyNote: "Design leadership review cycles run weekly on Thursdays.",
      overview:
        "Shape flagship member experiences across credit, wealth, and rewards journeys while elevating craft standards and cross-product design systems.",
      responsibilities: [
        "Own end-to-end interaction architecture for high-trust financial workflows and new product launches.",
        "Collaborate directly with founders and product VPs on interaction polish, motion rigor, and clarity.",
        "Mentor senior product designers and evolve reusable system patterns across mobile surfaces.",
      ],
      requiredSkills: [
        "Product Design",
        "Design Systems",
        "Mobile UX",
        "Prototyping",
        "Figma",
      ],
      preferredSkills: [
        "Motion Design",
        "Consumer Fintech",
        "Micro-interactions",
      ],
      experienceExpectations:
        "8–12 years crafting flagship consumer mobile products with demonstrable shipped portfolio depth.",
      qualifications:
        "Portfolio demonstrating shipped 0-to-1 consumer products and systematic craft.",
      hiringNotes:
        "Portfolio walkthrough is mandatory in round 1; candidates should present 2 deep-dive case studies.",
      partnerInstructions:
        "Include a direct portfolio link and note which shipped flows the candidate personally led.",
      matchingGuidance: {
        skills:
          "High craft in mobile interaction design, design systems governance, and rapid interactive prototyping.",
        experience:
          "8–12 years with IC principal scope across high-engagement consumer or fintech apps.",
        industry:
          "Consumer fintech, digital banking, high-craft consumer apps, or design-led product studios.",
        location:
          "Bengaluru onsite presence required; relocation support available for standout profiles.",
      },
    },
    {
      id: "job-phonepe-staff-go",
      title: "Staff Backend Engineer (Go)",
      companyName: "PhonePe",
      companyIndustry: "Digital Payments (Engineering)",
      companySize: "5,000+ employees",
      companyBrandAccent: "bg-indigo-50 text-indigo-700 border-indigo-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 6,
      experienceMaxYears: 10,
      experienceLabel: "6–10 yrs",
      employmentType: "Full-time",
      compensationRange: "₹48L – ₹64L",
      postedAt: daysAgo(baseDate, 9),
      status: "OPEN",
      priority: "Urgent",
      positionsCount: 3,
      urgencyNote: "Fast-track panel interviews scheduled within 72 hours of shortlist.",
      overview:
        "Build ultra-low-latency ledger, settlement, and UPI switching microservices handling tens of millions of daily financial transactions.",
      responsibilities: [
        "Design fault-tolerant Go microservices with strict idempotency and strong consistency guarantees.",
        "Optimize database sharding, Kafka event pipelines, and hot-path memory performance.",
        "Lead architecture reviews and guide senior engineers on distributed locking and concurrency safety.",
      ],
      requiredSkills: [
        "Go",
        "Microservices",
        "Kafka",
        "Distributed Systems",
        "PostgreSQL",
        "Redis",
      ],
      preferredSkills: [
        "UPI / Payment Switches",
        "Aerospike",
        "High-Throughput Ledgers",
      ],
      experienceExpectations:
        "6–10 years building backend systems in Go or Java/C++ with deep concurrency and database internals expertise.",
      hiringNotes:
        "Panel tests low-level system design, concurrency control, and failure recovery patterns.",
      partnerInstructions:
        "Confirm candidate comfort with Go as primary production language and hybrid Bengaluru attendance.",
      matchingGuidance: {
        skills:
          "Production Go expertise paired with Kafka event streaming and relational/NoSQL storage tuning.",
        experience:
          "6–10 years in high-QPS backend roles with ownership of mission-critical transactional paths.",
        industry:
          "Digital payments, banking tech, e-commerce checkout, or ad-tech / real-time bidding.",
        location:
          "Bengaluru hybrid (or candidates ready to relocate within 30–45 days).",
      },
    },
    {
      id: "job-groww-data-science",
      title: "Director of Data Science",
      companyName: "Groww",
      companyIndustry: "WealthTech & Investing (Data Science)",
      companySize: "1,800+ employees",
      companyBrandAccent: "bg-emerald-50 text-emerald-700 border-emerald-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 9,
      experienceMaxYears: 14,
      experienceLabel: "9–14 yrs",
      employmentType: "Full-time",
      compensationRange: "₹70L – ₹92L",
      postedAt: daysAgo(baseDate, 12),
      status: "OPEN",
      priority: "High",
      positionsCount: 1,
      urgencyNote: "Executive sponsor interviewing finalists over the next two weeks.",
      overview:
        "Lead applied machine learning, credit risk modeling, and personalization science teams powering retail investing and lending products.",
      responsibilities: [
        "Set the multi-quarter ML roadmap spanning underwriting risk, churn prediction, and investor personalization.",
        "Manage an 18-person group of applied scientists and ML engineers across three product verticals.",
        "Partner with Risk, Product, and Compliance leadership on explainable model governance.",
      ],
      requiredSkills: [
        "Machine Learning",
        "Python",
        "Credit Risk Modeling",
        "People Leadership",
        "SQL",
      ],
      preferredSkills: [
        "WealthTech / Lending",
        "Feature Stores",
        "Experimentation Platforms",
      ],
      experienceExpectations:
        "9–14 years in data science with 4+ years managing multi-squad applied ML teams in regulated or consumer domains.",
      qualifications:
        "M.S. or Ph.D. in Statistics, CS, Operations Research, or equivalent applied leadership track record.",
      hiringNotes:
        "Needs balanced strength in credit/risk modeling and executive stakeholder communication.",
      partnerInstructions:
        "Capture team size managed, business impact metrics, and regulatory model experience in summary.",
      matchingGuidance: {
        skills:
          "End-to-end ML lifecycle leadership, risk/personalization modeling, Python, and experimentation rigor.",
        experience:
          "9–14 years with Director/Head-level people management and cross-functional product alignment.",
        industry:
          "WealthTech, consumer lending, fintech risk, or large-scale marketplace personalization.",
        location:
          "Bengaluru hybrid; strong preference for local candidates already leading Indian fintech DS teams.",
      },
    },
    {
      id: "job-bajaj-finserv-cloud",
      title: "Principal Cloud Architect",
      companyName: "Bajaj Finserv",
      companyIndustry: "Enterprise Financial Services (Engineering)",
      companySize: "10,000+ employees",
      companyBrandAccent: "bg-sky-50 text-sky-700 border-sky-200",
      location: "Pune",
      workMode: "Hybrid",
      experienceMinYears: 10,
      experienceMaxYears: 15,
      experienceLabel: "10–15 yrs",
      employmentType: "Full-time",
      compensationRange: "₹52L – ₹68L",
      postedAt: daysAgo(baseDate, 14),
      status: "OPEN",
      priority: "High",
      positionsCount: 2,
      urgencyNote: "Enterprise cloud modernization milestone targets Q1 kickoff.",
      overview:
        "Define hybrid-cloud landing zones, security guardrails, and resilient microservices migration patterns across consumer lending and insurance platforms.",
      responsibilities: [
        "Author enterprise cloud reference architectures across Azure and AWS for regulated workloads.",
        "Lead architecture review boards covering FinOps, disaster recovery, and RBI compliance controls.",
        "Advise business unit CTOs on containerization and API gateway modernization.",
      ],
      requiredSkills: [
        "Cloud Architecture",
        "Azure",
        "AWS",
        "Kubernetes",
        "Security Compliance",
        "Terraform",
      ],
      preferredSkills: [
        "BFSI Regulatory Controls",
        "FinOps",
        "Enterprise API Gateways",
      ],
      experienceExpectations:
        "10–15 years in enterprise architecture with deep multi-cloud governance and regulated BFSI delivery.",
      qualifications:
        "Cloud Architect certifications (AWS/Azure) strongly valued alongside enterprise delivery.",
      hiringNotes:
        "Requires strong executive presence and comfort navigating enterprise security/compliance boards.",
      partnerInstructions:
        "Confirm willingness to work hybrid out of Pune (Viman Nagar campus).",
      matchingGuidance: {
        skills:
          "Multi-cloud governance (Azure + AWS), Terraform IaC, Kubernetes, and BFSI security posture.",
        experience:
          "10–15 years including Principal or Enterprise Architect ownership across large engineering orgs.",
        industry:
          "BFSI, enterprise fintech, banking modernization, or large-scale IT product transformation.",
        location: "Pune-based or open to relocating to Pune for hybrid work.",
      },
    },
    {
      id: "job-meridian-vpe",
      title: "VP of Engineering",
      companyName: "Meridian AI",
      companyIndustry: "Enterprise AI Infrastructure (Engineering)",
      companySize: "180 employees (Series B)",
      companyBrandAccent: "bg-violet-50 text-violet-700 border-violet-200",
      location: "Remote",
      workMode: "Remote",
      experienceMinYears: 12,
      experienceMaxYears: 16,
      experienceLabel: "12–16 yrs",
      employmentType: "Full-time",
      postedAt: daysAgo(baseDate, 8),
      status: "OPEN",
      priority: "Urgent",
      positionsCount: 1,
      urgencyNote:
        "Founder-led search; compensation structured on custom executive equity + cash.",
      overview:
        "Scale a 55-person distributed engineering organization building low-latency inference orchestration and enterprise LLM governance tooling.",
      responsibilities: [
        "Scale engineering from 55 to 110+ across platform, inference runtime, and enterprise product pods.",
        "Partner with CEO and CTO on technical strategy, enterprise reliability SLAs, and hiring velocity.",
        "Establish engineering execution cadence for Fortune 500 enterprise rollouts.",
      ],
      requiredSkills: [
        "Engineering Leadership",
        "Distributed Systems",
        "AI Infrastructure",
        "Org Scaling",
        "Python",
      ],
      preferredSkills: [
        "Series B–D SaaS Scaling",
        "GPU Inference",
        "Enterprise Security",
      ],
      experienceExpectations:
        "12–16 years overall, with 5+ years leading 40+ person engineering orgs in high-growth B2B SaaS or AI infrastructure.",
      hiringNotes:
        "Compensation package is tailored at executive band (undisclosed upfront; base + meaningful Series B equity).",
      partnerInstructions:
        "Verify candidate has scaled multi-team B2B infrastructure orgs beyond 40 engineers.",
      matchingGuidance: {
        skills:
          "Executive engineering scaling, distributed systems architecture, and enterprise SaaS delivery.",
        experience:
          "12–16 years with VP/Head of Engineering ownership across Series A–C growth stages.",
        industry:
          "AI infrastructure, developer tools, cloud data platforms, or enterprise B2B SaaS.",
        location:
          "Remote across India / APAC time zones with quarterly leadership offsites.",
      },
    },
    {
      id: "job-harbor-sec-arch",
      title: "Senior Security Architect",
      companyName: "Harbor Security",
      companyIndustry: "Cybersecurity SaaS (Engineering)",
      companySize: "420 employees",
      companyBrandAccent: "bg-teal-50 text-teal-700 border-teal-200",
      location: "Mumbai",
      workMode: "Hybrid",
      experienceMinYears: 6,
      experienceMaxYears: 9,
      experienceLabel: "6–9 yrs",
      employmentType: "Contract",
      compensationRange: "₹3.5L – ₹4.5L / mo",
      postedAt: daysAgo(baseDate, 7),
      status: "OPEN",
      priority: "Standard",
      positionsCount: 2,
      urgencyNote:
        "6-month initial contract with high likelihood of full-time conversion.",
      overview:
        "Lead zero-trust cloud security architecture, threat modeling, and SOC2/ISO27001 technical controls for Harbor Security's enterprise SaaS platform.",
      responsibilities: [
        "Conduct threat modeling and architecture reviews for multi-tenant SaaS APIs and data pipelines.",
        "Implement zero-trust IAM, workload identity federation, and automated security posture checks.",
        "Collaborate with DevSecOps to embed vulnerability remediation into CI/CD pipelines.",
      ],
      requiredSkills: [
        "Zero Trust",
        "Cloud Security",
        "IAM",
        "Threat Modeling",
        "AWS",
        "DevSecOps",
      ],
      preferredSkills: [
        "SOC2 / ISO27001",
        "Kubernetes Security",
        "OPA / Policy-as-Code",
      ],
      experienceExpectations:
        "6–9 years in cloud/application security architecture, including hands-on AWS security hardening.",
      hiringNotes:
        "Ideal for independent security architects or senior practitioners available within 2 weeks.",
      partnerInstructions:
        "Confirm contract engagement preference (6-month initial retainer) during initial screening.",
      matchingGuidance: {
        skills:
          "Deep AWS IAM/VPC security, threat modeling, Kubernetes hardening, and CI/CD security controls.",
        experience: "6–9 years in product or cloud security architecture roles.",
        industry:
          "Cybersecurity SaaS, fintech security, or enterprise cloud platforms.",
        location: "Mumbai hybrid (Lower Parel) 2 days/week.",
      },
    },
    {
      id: "job-razorpay-pm-checkout",
      title: "Group Product Manager, Checkout",
      companyName: "Razorpay",
      companyIndustry: "Fintech & Payments (Product Management)",
      companySize: "2,500+ employees",
      companyBrandAccent: "bg-blue-50 text-blue-700 border-blue-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 8,
      experienceMaxYears: 12,
      experienceLabel: "8–12 yrs",
      employmentType: "Full-time",
      compensationRange: "₹58L – ₹76L",
      postedAt: daysAgo(baseDate, 4),
      status: "OPEN",
      priority: "High",
      positionsCount: 1,
      urgencyNote: "Prioritized checkout conversion & UPI AutoPay product charter.",
      overview:
        "Own merchant checkout conversion, 1-click payment experiences, and cross-border payment product strategy across mobile web and SDK surfaces.",
      responsibilities: [
        "Lead a pod of 4 senior PMs owning checkout conversion, saved-instrument flows, and fraud friction.",
        "Drive A/B experimentation and merchant advisory councils across enterprise retail accounts.",
        "Partner with Payments Infrastructure and Risk engineering on sub-second checkout latency.",
      ],
      requiredSkills: [
        "Product Management",
        "Payments & Checkout",
        "Experimentation",
        "SQL",
        "People Leadership",
      ],
      preferredSkills: ["UPI AutoPay", "B2B2C SaaS", "Conversion Funnel"],
      experienceExpectations:
        "8–12 years in product management with 3+ years managing PMs in payments, fintech, or e-commerce checkout.",
      qualifications: "B.Tech or MBA with proven consumer/fintech scale metrics.",
      hiringNotes:
        "Looking for strong metrics fluency around authorization rates and checkout drop-offs.",
      partnerInstructions:
        "Include concrete conversion uplift or GMV scale outcomes in candidate summary.",
      matchingGuidance: {
        skills:
          "Checkout optimization, payments domain fluency, SQL analytics, and PM mentorship.",
        experience: "8–12 years with Group PM or Lead PM team ownership.",
        industry: "Digital payments, e-commerce checkout, or consumer fintech.",
        location: "Bengaluru hybrid.",
      },
    },
    {
      id: "job-kestrel-ent-sales",
      title: "Enterprise Account Executive, APAC",
      companyName: "Kestrel Logistics",
      companyIndustry: "Supply Chain SaaS (Sales)",
      companySize: "520 employees",
      companyBrandAccent: "bg-orange-50 text-orange-700 border-orange-200",
      location: "Mumbai",
      workMode: "Hybrid",
      experienceMinYears: 6,
      experienceMaxYears: 10,
      experienceLabel: "6–10 yrs",
      employmentType: "Full-time",
      compensationRange: "₹38L – ₹52L OTE",
      postedAt: daysAgo(baseDate, 3),
      status: "OPEN",
      priority: "High",
      positionsCount: 2,
      urgencyNote: "Q1 enterprise territory expansion across India & SEA.",
      overview:
        "Close multi-year supply chain visibility and warehouse orchestration contracts ($100K–$400K ACV) with Fortune 500 manufacturing and retail accounts.",
      responsibilities: [
        "Manage full-cycle enterprise deals from CXO discovery through procurement and legal close.",
        "Collaborate with Solutions Engineering on ROI business cases and pilot scoping.",
        "Consistently forecast pipeline and exceed annual recurring revenue quotas.",
      ],
      requiredSkills: [
        "Enterprise Sales",
        "B2B SaaS",
        "MEDDPICC",
        "CXO Negotiation",
        "Pipeline Management",
      ],
      preferredSkills: ["Supply Chain Tech", "ERP Integrations", "APAC Markets"],
      experienceExpectations:
        "6–10 years closing six-figure B2B enterprise SaaS deals with documented quota attainment.",
      hiringNotes:
        "VP of Sales prefers candidates who built pipeline independently alongside SDR support.",
      partnerInstructions:
        "Note average ACV closed, largest single deal size, and past 2 years' quota attainment.",
      matchingGuidance: {
        skills:
          "Complex enterprise SaaS deal cycles, MEDDPICC qualification, and multi-threaded executive selling.",
        experience: "6–10 years in enterprise B2B software sales.",
        industry:
          "Supply chain SaaS, logistics tech, enterprise ERP, or vertical B2B SaaS.",
        location: "Mumbai hybrid with regional travel across India & Singapore.",
      },
    },
    {
      id: "job-cred-biz-dev",
      title: "Head of Strategic Partnerships",
      companyName: "CRED",
      companyIndustry: "Consumer Fintech (Business Development)",
      companySize: "1,200+ employees",
      companyBrandAccent: "bg-slate-100 text-slate-800 border-slate-300",
      location: "Bengaluru",
      workMode: "Onsite",
      experienceMinYears: 8,
      experienceMaxYears: 13,
      experienceLabel: "8–13 yrs",
      employmentType: "Full-time",
      compensationRange: "₹54L – ₹70L",
      postedAt: daysAgo(baseDate, 5),
      status: "OPEN",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote: "Strategic bank & NBFC co-lending alliance expansion.",
      overview:
        "Structure and negotiate strategic alliances with Tier-1 banks, card networks, and premier lifestyle brands across CRED Pay and credit verticals.",
      responsibilities: [
        "Lead commercial negotiations with banking CXOs, card networks, and co-brand partners.",
        "Design joint go-to-market economics, revenue sharing, and SLA governance.",
        "Partner with Legal, Compliance, and Product to launch partner integrations on schedule.",
      ],
      requiredSkills: [
        "Business Development",
        "Strategic Partnerships",
        "Fintech Alliances",
        "Commercial Negotiation",
        "Financial Modeling",
      ],
      preferredSkills: [
        "Card Networks / Banks",
        "Co-Lending Structures",
        "Executive Stakeholder Mgmt",
      ],
      experienceExpectations:
        "8–13 years in fintech business development, bank alliances, or corporate strategy.",
      qualifications: "MBA from premier institution or equivalent fintech BD leadership.",
      hiringNotes:
        "Must have closed marquee bank or NBFC partnership deals in India.",
      partnerInstructions:
        "List key banking/fintech partnerships structured and launched end-to-end.",
      matchingGuidance: {
        skills:
          "Commercial deal structuring, fintech ecosystem relationships, and executive negotiation.",
        experience: "8–13 years in BD/Partnerships within fintech or banking.",
        industry: "Consumer fintech, card networks, digital banking, or payments.",
        location: "Bengaluru onsite.",
      },
    },
    {
      id: "job-bajaj-fpna-lead",
      title: "AVP, Strategic Finance & FP&A",
      companyName: "Bajaj Finserv",
      companyIndustry: "Enterprise Financial Services (Finance)",
      companySize: "10,000+ employees",
      companyBrandAccent: "bg-sky-50 text-sky-700 border-sky-200",
      location: "Pune",
      workMode: "Hybrid",
      experienceMinYears: 7,
      experienceMaxYears: 11,
      experienceLabel: "7–11 yrs",
      employmentType: "Full-time",
      compensationRange: "₹40L – ₹52L",
      postedAt: daysAgo(baseDate, 6),
      status: "OPEN",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote: "Annual operating plan cycle leadership requirement.",
      overview:
        "Lead business unit FP&A, unit-economics modeling, capital allocation reviews, and board reporting across digital lending portfolios.",
      responsibilities: [
        "Own quarterly P&L forecasting, cohort NIM analysis, and credit-loss sensitivity modeling.",
        "Partner with business heads on pricing, customer acquisition payback, and operating leverage.",
        "Automate financial reporting workflows across ERP and data warehouse tools.",
      ],
      requiredSkills: [
        "FP&A",
        "Financial Modeling",
        "Unit Economics",
        "NBFC / Lending Finance",
        "SQL",
      ],
      preferredSkills: ["Chartered Accountant (CA)", "Power BI", "Board Reporting"],
      experienceExpectations:
        "7–11 years in strategic finance or FP&A within NBFCs, fintech lending, or digital banking.",
      qualifications: "CA or MBA (Finance) strongly preferred.",
      hiringNotes:
        "Strong preference for candidates with hands-on consumer lending cohort economics.",
      partnerInstructions:
        "Highlight CA/MBA credentials and portfolio AUM size supported.",
      matchingGuidance: {
        skills:
          "NBFC/fintech P&L modeling, cohort unit economics, and executive board presentation.",
        experience: "7–11 years in FP&A or strategic finance.",
        industry: "NBFCs, consumer lending fintech, retail banking, or Big 4 TS.",
        location: "Pune hybrid.",
      },
    },
    {
      id: "job-groww-talent-hr",
      title: "Head of People & Talent Strategy",
      companyName: "Groww",
      companyIndustry: "WealthTech & Investing (Human Resources)",
      companySize: "1,800+ employees",
      companyBrandAccent: "bg-emerald-50 text-emerald-700 border-emerald-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 10,
      experienceMaxYears: 15,
      experienceLabel: "10–15 yrs",
      employmentType: "Full-time",
      compensationRange: "₹55L – ₹72L",
      postedAt: daysAgo(baseDate, 2),
      status: "OPEN",
      priority: "High",
      positionsCount: 1,
      urgencyNote: "CHRO succession & engineering talent scaling priority.",
      overview:
        "Direct people partnering, leadership hiring strategy, performance calibration, and org design across engineering, product, and compliance teams.",
      responsibilities: [
        "Lead a 14-person HRBP and Talent Strategy organization across product and technology verticals.",
        "Partner with founders and VPs on executive hiring, compensation benchmarks, and retention.",
        "Design scalable manager enablement and career-laddering frameworks.",
      ],
      requiredSkills: [
        "HR Strategy",
        "HRBP Leadership",
        "Org Design",
        "Compensation & Rewards",
        "Talent Acquisition",
      ],
      preferredSkills: [
        "High-Growth Fintech HR",
        "Executive Hiring",
        "People Analytics",
      ],
      experienceExpectations:
        "10–15 years in progressive HRBP and Talent leadership within product-first tech companies.",
      qualifications: "MBA in HR (XLRI, TISS, MDI, or equivalent).",
      hiringNotes:
        "Seeking strategic people leaders who have scaled 1,000+ employee tech orgs.",
      partnerInstructions:
        "Emphasize tech-org scaling experience and executive stakeholder partnering.",
      matchingGuidance: {
        skills:
          "Strategic HRBP leadership, org design, compensation design, and tech talent strategy.",
        experience: "10–15 years leading HR/People teams in product tech firms.",
        industry: "Consumer tech, fintech, or high-growth SaaS.",
        location: "Bengaluru hybrid.",
      },
    },
    {
      id: "job-northstar-gtm",
      title: "Head of GTM Systems",
      companyName: "Northstar Cloud",
      companyIndustry: "B2B Cloud Observability (Operations)",
      companySize: "650 employees",
      companyBrandAccent: "bg-amber-50 text-amber-800 border-amber-200",
      location: "Gurugram",
      workMode: "Hybrid",
      experienceMinYears: 7,
      experienceMaxYears: 10,
      experienceLabel: "7–10 yrs",
      employmentType: "Full-time",
      compensationRange: "₹42L – ₹54L",
      postedAt: daysAgo(baseDate, 16),
      status: "PAUSED",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote:
        "Role paused temporarily while hiring committee evaluates active finalists.",
      overview:
        "Own revenue systems architecture across Salesforce, billing automation, product-led growth telemetry, and partner attribution pipelines.",
      responsibilities: [
        "Architect enterprise RevOps data flows linking product usage telemetry with CRM workflows.",
        "Lead a cross-functional systems team supporting Sales, Partnerships, and Finance.",
        "Standardize attribution, quota capacity tooling, and automated deal-desk workflows.",
      ],
      requiredSkills: [
        "RevOps Systems",
        "Salesforce",
        "SQL",
        "Data Pipelines",
        "Billing Automation",
      ],
      preferredSkills: ["Snowflake", "dbt", "Enterprise SaaS GTM"],
      experienceExpectations:
        "7–10 years in GTM/RevOps systems engineering for B2B SaaS organizations.",
      hiringNotes:
        "Intake paused by client for 2 weeks; existing submitted candidates remain in review.",
      partnerInstructions:
        "Do not claim new leads on this role while status is PAUSED. Continue tracking active submissions.",
      matchingGuidance: {
        skills:
          "Enterprise CRM architecture, SQL/warehouse modeling, and SaaS billing integrations.",
        experience: "7–10 years owning GTM systems in B2B SaaS.",
        industry: "B2B SaaS, developer infrastructure, or enterprise cloud.",
        location: "Gurugram hybrid.",
      },
    },
    {
      id: "job-kestrel-supply-ops",
      title: "Director of Marketplace Operations",
      companyName: "Kestrel Logistics",
      companyIndustry: "Supply Chain SaaS (Operations)",
      companySize: "520 employees",
      companyBrandAccent: "bg-orange-50 text-orange-700 border-orange-200",
      location: "Delhi NCR",
      workMode: "Onsite",
      experienceMinYears: 8,
      experienceMaxYears: 12,
      experienceLabel: "8–12 yrs",
      employmentType: "Full-time",
      compensationRange: "₹44L – ₹58L",
      postedAt: daysAgo(baseDate, 18),
      status: "PAUSED",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote: "Paused pending Q1 regional hub consolidation.",
      overview:
        "Direct carrier SLA compliance, control-tower exception workflows, and regional fulfillment network optimization across North India.",
      responsibilities: [
        "Manage regional ops hubs and carrier network SLAs across 120+ enterprise shippers.",
        "Partner with Product to automate exception triage and SLA telemetry.",
        "Drive unit-cost optimization across linehaul and last-mile partners.",
      ],
      requiredSkills: [
        "Operations Leadership",
        "Supply Chain",
        "SLA Governance",
        "SQL",
        "Process Automation",
      ],
      preferredSkills: ["B2B Logistics", "Control Tower Ops", "Lean Six Sigma"],
      experienceExpectations:
        "8–12 years scaling marketplace or B2B logistics operations.",
      hiringNotes:
        "Paused during hub restructuring; existing submissions remain under review.",
      partnerInstructions:
        "New claims and submissions are paused while status is PAUSED.",
      matchingGuidance: {
        skills: "Marketplace SLA governance, network ops, and analytical ops tooling.",
        experience: "8–12 years in logistics or marketplace operations.",
        industry: "B2B logistics, supply chain SaaS, or e-commerce fulfillment.",
        location: "Delhi NCR onsite.",
      },
    },
    {
      id: "job-veridian-ml-ops",
      title: "Lead MLOps Engineer",
      companyName: "Veridian Health",
      companyIndustry: "Healthcare Analytics (Data Science)",
      companySize: "900 employees",
      companyBrandAccent: "bg-rose-50 text-rose-700 border-rose-200",
      location: "Hyderabad",
      workMode: "Onsite",
      experienceMinYears: 5,
      experienceMaxYears: 8,
      experienceLabel: "5–8 yrs",
      employmentType: "Full-time",
      compensationRange: "₹36L – ₹48L",
      postedAt: daysAgo(baseDate, 24),
      status: "CLOSED",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote:
        "Position filled; retained in catalog for historical pipeline reference.",
      overview:
        "Build HIPAA-compliant model training pipelines, model registry governance, and automated drift monitoring for clinical decision support models.",
      responsibilities: [
        "Operate reproducible ML training and batch inference workflows on Kubernetes.",
        "Maintain model lineage, audit logging, and automated data-drift alerting.",
        "Partner with data scientists to containerize and benchmark inference workloads.",
      ],
      requiredSkills: ["MLOps", "Kubernetes", "Python", "MLflow", "AWS"],
      preferredSkills: ["Healthcare Compliance", "Airflow", "Terraform"],
      experienceExpectations: "5–8 years in MLOps or ML platform engineering.",
      hiringNotes: "Offer accepted; requisition is now closed.",
      partnerInstructions:
        "Role closed. No new lead claims or candidate submissions are permitted.",
      matchingGuidance: {
        skills:
          "Production MLOps orchestration, Kubernetes, Python, and automated model monitoring.",
        experience: "5–8 years building ML infrastructure.",
        industry: "Healthcare tech, life sciences, or regulated enterprise ML.",
        location: "Hyderabad onsite.",
      },
    },
    {
      id: "job-phonepe-hr-bp",
      title: "Senior HR Business Partner",
      companyName: "PhonePe",
      companyIndustry: "Digital Payments (Human Resources)",
      companySize: "5,000+ employees",
      companyBrandAccent: "bg-indigo-50 text-indigo-700 border-indigo-200",
      location: "Bengaluru",
      workMode: "Hybrid",
      experienceMinYears: 6,
      experienceMaxYears: 9,
      experienceLabel: "6–9 yrs",
      employmentType: "Full-time",
      compensationRange: "₹30L – ₹40L",
      postedAt: daysAgo(baseDate, 30),
      status: "CLOSED",
      priority: "Standard",
      positionsCount: 1,
      urgencyNote: "Requisition closed after internal/partner pipeline completion.",
      overview:
        "Partner with payments engineering leadership on talent retention, performance calibration, and manager coaching.",
      responsibilities: [
        "Advise engineering directors on org health, attrition mitigation, and succession planning.",
        "Run semi-annual compensation and promotion calibrations.",
      ],
      requiredSkills: [
        "HRBP",
        "Stakeholder Management",
        "Performance Management",
        "People Analytics",
      ],
      preferredSkills: ["Fintech Tech HR", "Org Effectiveness"],
      experienceExpectations: "6–9 years in tech HRBP roles.",
      hiringNotes: "Closed historical requisition.",
      partnerInstructions:
        "Role closed. Retained for historical audit and reporting.",
      matchingGuidance: {
        skills: "Engineering HRBP partnering and talent calibration.",
        experience: "6–9 years in tech product companies.",
        industry: "Fintech or consumer technology.",
        location: "Bengaluru hybrid.",
      },
    },
  ];
}
