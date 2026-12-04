import courseConsolidation from "./courseConsolidation.json" with { type: "json" };

const courses = [
  // =========================
  // CODING — 12 COURSES
  // =========================

  {
    id: "python",
    title: "Python Programming",
    category: "Coding",
    description: "Learn Python from the fundamentals to real-world projects.",
    level: "Beginner",
  },
  {
    id: "javascript",
    title: "JavaScript",
    category: "Coding",
    description: "Master JavaScript and build interactive applications.",
    level: "Beginner",
  },
  {
    id: "java",
    title: "Java Programming",
    category: "Coding",
    description: "Learn Java programming and object-oriented development.",
    level: "Beginner",
  },
  {
    id: "cpp",
    title: "C++ Programming",
    category: "Coding",
    description: "Learn C++ programming, memory, and object-oriented concepts.",
    level: "Intermediate",
  },
  {
    id: "c-programming",
    title: "C Programming",
    category: "Coding",
    description: "Build a strong programming foundation with C.",
    level: "Beginner",
  },
  {
    id: "csharp",
    title: "C# Programming",
    category: "Coding",
    description: "Learn C# and build modern applications.",
    level: "Beginner",
  },
  {
    id: "typescript",
    title: "TypeScript",
    category: "Coding",
    description: "Write safer and more scalable JavaScript with TypeScript.",
    level: "Intermediate",
  },
  {
    id: "go",
    title: "Go Programming",
    category: "Coding",
    description: "Learn Go and build fast, reliable applications.",
    level: "Intermediate",
  },
  {
    id: "rust",
    title: "Rust Programming",
    category: "Coding",
    description: "Explore safe systems programming with Rust.",
    level: "Advanced",
  },
  {
    id: "php",
    title: "PHP Programming",
    category: "Coding",
    description: "Learn PHP and build dynamic web applications.",
    level: "Beginner",
  },
  {
    id: "kotlin",
    title: "Kotlin",
    category: "Coding",
    description: "Learn Kotlin for modern application development.",
    level: "Intermediate",
  },
  {
    id: "swift",
    title: "Swift Programming",
    category: "Coding",
    description: "Learn Swift for modern application development.",
    level: "Intermediate",
  },

  // =========================
  // TECH ENGINES — 8 COURSES
  // =========================

  {
    id: "game-engine",
    title: "How Game Engines Work",
    category: "Tech Engines",
    description: "Understand the technology behind modern game engines.",
    level: "Intermediate",
  },
  {
    id: "search-engine",
    title: "How Search Engines Work",
    category: "Tech Engines",
    description: "Learn how search engines crawl, index, and rank information.",
    level: "Intermediate",
  },
  {
    id: "browser-engine",
    title: "How Browser Engines Work",
    category: "Tech Engines",
    description: "Understand how browsers turn code into web pages.",
    level: "Intermediate",
  },
  {
    id: "ai-engine",
    title: "How AI Engines Work",
    category: "Tech Engines",
    description: "Explore the foundations behind modern AI systems.",
    level: "Intermediate",
  },
  {
    id: "rendering-engine",
    title: "Rendering Engines",
    category: "Tech Engines",
    description: "Learn how software renders graphics and interfaces.",
    level: "Advanced",
  },
  {
    id: "recommendation-engine",
    title: "Recommendation Engines",
    category: "Tech Engines",
    description: "Learn how platforms recommend content to users.",
    level: "Intermediate",
  },
  {
    id: "compiler-engine",
    title: "How Compilers Work",
    category: "Tech Engines",
    description: "Understand how source code becomes executable programs.",
    level: "Advanced",
  },
  {
    id: "web-crawler",
    title: "Building Web Crawlers",
    category: "Tech Engines",
    description: "Learn how automated systems discover information online.",
    level: "Intermediate",
  },

  // =========================
  // AI TOOLS — 20 COURSES
  // =========================

  {
    id: "ai-fundamentals",
    title: "AI Fundamentals",
    category: "AI Tools",
    description: "Understand artificial intelligence, machine learning concepts, and modern AI systems.",
    level: "Beginner",
  },
  {
    id: "prompt-engineering",
    title: "Prompt Engineering",
    category: "AI Tools",
    description: "Learn how to communicate effectively with AI models and design reliable prompts.",
    level: "Beginner",
  },
  {
    id: "ai-productivity-tools",
    title: "AI Productivity Tools",
    category: "AI Tools",
    description: "Use AI tools to plan, write, organize, summarize, and accelerate everyday work.",
    level: "Beginner",
  },
  {
    id: "ai-research-knowledge-tools",
    title: "AI Research & Knowledge Tools",
    category: "AI Tools",
    description: "Use AI for research, source review, note-taking, and structured knowledge work.",
    level: "Beginner",
  },
  {
    id: "ai-api-development",
    title: "Building with AI APIs",
    category: "AI Tools",
    description: "Integrate AI models into applications with safe, observable API workflows.",
    level: "Intermediate",
  },
  {
    id: "ai-chatbots",
    title: "Building AI Chatbots",
    category: "AI Tools",
    description: "Build useful conversational applications with context, feedback, and guardrails.",
    level: "Intermediate",
  },
  {
    id: "ai-applications",
    title: "AI-Powered Applications",
    category: "AI Tools",
    description: "Build practical applications powered by artificial intelligence.",
    level: "Intermediate",
  },
  {
    id: "rag-ai-knowledge-bases",
    title: "RAG & AI Knowledge Bases",
    category: "AI Tools",
    description: "Build retrieval-augmented experiences that ground AI answers in useful knowledge.",
    level: "Intermediate",
  },
  {
    id: "ai-coding-tools",
    title: "AI Coding Tools",
    category: "AI Tools",
    description: "Use AI coding assistants for exploration, implementation, testing, and review.",
    level: "Intermediate",
  },
  {
    id: "ai-automation",
    title: "AI Automation",
    category: "AI Tools",
    description: "Design reliable automations that connect AI steps to practical workflows.",
    level: "Intermediate",
  },
  {
    id: "ai-agents",
    title: "AI Agents",
    category: "AI Tools",
    description: "Learn how autonomous AI agents work and how to build bounded, useful systems.",
    level: "Advanced",
  },
  {
    id: "local-ai-ollama",
    title: "Local AI with Ollama",
    category: "AI Tools",
    description: "Run and evaluate local language models with Ollama and responsible resource planning.",
    level: "Advanced",
  },
  {
    id: "multimodal-ai",
    title: "Multimodal AI",
    category: "AI Tools",
    description: "Build AI workflows that reason across text, images, audio, and other modalities.",
    level: "Advanced",
  },
  {
    id: "ai-image-video-generation",
    title: "AI Image & Video Generation",
    category: "AI Tools",
    description: "Create controlled image and video workflows with prompts, references, and evaluation.",
    level: "Advanced",
  },
  {
    id: "production-ai-engineering",
    title: "Production AI Engineering",
    category: "AI Tools",
    description: "Move AI features toward production with evaluation, reliability, observability, and cost controls.",
    level: "Advanced",
  },
  {
    id: "ai-security",
    title: "AI Security",
    category: "AI Tools",
    description: "Protect AI systems from unsafe inputs, data leakage, abuse, and insecure integrations.",
    level: "Advanced",
  },
  {
    id: "ai-backend-engineering",
    title: "AI + Backend Engineering",
    category: "AI Tools",
    description: "Connect AI features to APIs, databases, queues, authentication, and backend services.",
    level: "Advanced",
  },
  {
    id: "ai-cloud",
    title: "AI + Cloud",
    category: "AI Tools",
    description: "Design cloud architectures for AI workloads with practical scaling, security, and cost choices.",
    level: "Advanced",
  },
  {
    id: "ai-agents-mcp-tools",
    title: "AI Agents with MCP & Tools",
    category: "AI Tools",
    description: "Build bounded agents that use tools and MCP-style context connections safely and deliberately.",
    level: "Advanced",
  },
  {
    id: "ai-saas-products",
    title: "Building AI SaaS Products",
    category: "AI Tools",
    description: "Plan, build, secure, and operate multi-user SaaS products powered by AI.",
    level: "Advanced",
  },

  // =========================
  // DEVELOPER TOOLS — 10 COURSES
  // =========================

  {
    id: "git",
    title: "Git",
    category: "Developer Tools",
    description: "Learn version control and manage your code effectively.",
    level: "Beginner",
  },
  {
    id: "github",
    title: "GitHub",
    category: "Developer Tools",
    description: "Learn collaboration, repositories, branches, and pull requests.",
    level: "Beginner",
  },
  {
    id: "docker",
    title: "Docker",
    category: "Developer Tools",
    description: "Learn containers and modern application deployment.",
    level: "Intermediate",
  },
  {
    id: "vscode",
    title: "VS Code",
    category: "Developer Tools",
    description: "Master Visual Studio Code for efficient development.",
    level: "Beginner",
  },
  {
    id: "npm",
    title: "npm",
    category: "Developer Tools",
    description: "Learn JavaScript package management with npm.",
    level: "Beginner",
  },
  {
    id: "terminal",
    title: "Command Line",
    category: "Developer Tools",
    description: "Master the terminal and command-line development.",
    level: "Beginner",
  },
  {
    id: "postman",
    title: "Postman",
    category: "Developer Tools",
    description: "Test and work with APIs using Postman.",
    level: "Beginner",
  },
  {
    id: "vercel",
    title: "Vercel",
    category: "Developer Tools",
    description: "Learn how to deploy modern web applications.",
    level: "Beginner",
  },
  {
    id: "linux",
    title: "Linux",
    category: "Developer Tools",
    description: "Learn Linux fundamentals for developers.",
    level: "Intermediate",
  },
  {
    id: "devtools",
    title: "Browser DevTools",
    category: "Developer Tools",
    description: "Debug and inspect modern web applications.",
    level: "Beginner",
  },

  // =========================
  // WEB TECHNOLOGIES — 15 COURSES
  // =========================

  {
    id: "html",
    title: "HTML",
    category: "Web Technologies",
    description: "Learn the structure of modern web pages.",
    level: "Beginner",
  },
  {
    id: "css",
    title: "CSS",
    category: "Web Technologies",
    description: "Learn how to style and design websites.",
    level: "Beginner",
  },
  {
    id: "responsive-design",
    title: "Responsive Web Design",
    category: "Web Technologies",
    description: "Build websites that work across phones, tablets, and desktops.",
    level: "Beginner",
  },
  {
    id: "react",
    title: "React",
    category: "Web Technologies",
    description: "Build modern user interfaces with React.",
    level: "Intermediate",
  },
  {
    id: "nodejs",
    title: "Node.js",
    category: "Web Technologies",
    description: "Build backend applications using Node.js.",
    level: "Intermediate",
  },
  {
    id: "express",
    title: "Express.js",
    category: "Web Technologies",
    description: "Build APIs and web servers with Express.",
    level: "Intermediate",
  },
  {
    id: "rest-api",
    title: "REST APIs",
    category: "Web Technologies",
    description: "Understand and build RESTful APIs.",
    level: "Intermediate",
  },
  {
    id: "nextjs",
    title: "Next.js",
    category: "Web Technologies",
    description: "Build full-stack React applications with Next.js.",
    level: "Intermediate",
  },
  {
    id: "tailwind",
    title: "Tailwind CSS",
    category: "Web Technologies",
    description: "Build modern interfaces using utility-first CSS.",
    level: "Beginner",
  },
  {
    id: "web-security",
    title: "Web Security",
    category: "Web Technologies",
    description: "Learn the fundamentals of securing web applications.",
    level: "Intermediate",
  },
  {
    id: "authentication",
    title: "Web Authentication",
    category: "Web Technologies",
    description: "Learn login, sessions, tokens, and authentication systems.",
    level: "Intermediate",
  },
  {
    id: "websockets",
    title: "WebSockets",
    category: "Web Technologies",
    description: "Build real-time applications using WebSockets.",
    level: "Advanced",
  },
  {
    id: "pwa",
    title: "Progressive Web Apps",
    category: "Web Technologies",
    description: "Build installable and offline-capable web applications.",
    level: "Intermediate",
  },
  {
    id: "frontend-projects",
    title: "Frontend Projects",
    category: "Web Technologies",
    description: "Build real-world frontend projects.",
    level: "Intermediate",
  },
  {
    id: "fullstack",
    title: "Full-Stack Development",
    category: "Web Technologies",
    description: "Combine frontend and backend technologies to build complete applications.",
    level: "Advanced",
  },

  // =========================
  // DATABASES — 19 COURSES
  // =========================

  {
    id: "database-fundamentals",
    title: "Database Fundamentals",
    category: "Databases",
    description: "Learn how databases store, organize, query, and protect application data.",
    level: "Beginner",
  },
  {
    id: "sql",
    title: "SQL Fundamentals",
    category: "Databases",
    description: "Learn how relational databases store and query data with SQL.",
    level: "Beginner",
  },
  {
    id: "mongodb",
    title: "MongoDB",
    category: "Databases",
    description: "Learn document database development with MongoDB and practical data modeling.",
    level: "Beginner",
  },
  {
    id: "mysql",
    title: "MySQL",
    category: "Databases",
    description: "Build applications using MySQL schemas, queries, and reliable data practices.",
    level: "Beginner",
  },
  {
    id: "database-tools-gui",
    title: "Database Tools & GUI",
    category: "Databases",
    description: "Use database clients, GUI tools, consoles, and safe workflows to inspect data.",
    level: "Beginner",
  },
  {
    id: "postgresql",
    title: "PostgreSQL",
    category: "Databases",
    description: "Build robust PostgreSQL applications with schemas, queries, and production habits.",
    level: "Intermediate",
  },
  {
    id: "database-design",
    title: "Database Design",
    category: "Databases",
    description: "Design scalable and efficient schemas that match real application requirements.",
    level: "Intermediate",
  },
  {
    id: "advanced-sql",
    title: "Advanced SQL",
    category: "Databases",
    description: "Use joins, subqueries, window functions, CTEs, and query reasoning effectively.",
    level: "Intermediate",
  },
  {
    id: "database-indexing-performance",
    title: "Database Indexing & Performance",
    category: "Databases",
    description: "Improve query performance with indexes, plans, measurements, and careful trade-offs.",
    level: "Intermediate",
  },
  {
    id: "redis-caching",
    title: "Redis & Caching",
    category: "Databases",
    description: "Use Redis and caching patterns to reduce latency while handling freshness safely.",
    level: "Intermediate",
  },
  {
    id: "nosql-databases",
    title: "NoSQL Databases",
    category: "Databases",
    description: "Compare document, key-value, wide-column, and graph database modeling choices.",
    level: "Intermediate",
  },
  {
    id: "database-integration",
    title: "Database Integration",
    category: "Databases",
    description: "Connect application services to databases with validation, transactions, and clear boundaries.",
    level: "Intermediate",
  },
  {
    id: "database-security",
    title: "Database Security",
    category: "Databases",
    description: "Protect application databases with access control, encryption, auditing, and safe backups.",
    level: "Advanced",
  },
  {
    id: "database-administration",
    title: "Database Administration",
    category: "Databases",
    description: "Operate databases through backups, migrations, users, maintenance, and incident response.",
    level: "Advanced",
  },
  {
    id: "database-scaling",
    title: "Database Scaling",
    category: "Databases",
    description: "Scale database workloads with replication, partitioning, caching, and capacity planning.",
    level: "Advanced",
  },
  {
    id: "distributed-databases",
    title: "Distributed Databases",
    category: "Databases",
    description: "Understand consistency, replication, partitioning, and failure in distributed data systems.",
    level: "Advanced",
  },
  {
    id: "cloud-databases",
    title: "Cloud Databases",
    category: "Databases",
    description: "Choose and operate managed cloud databases with security, scaling, and cost awareness.",
    level: "Advanced",
  },
  {
    id: "production-database-engineering",
    title: "Production Database Engineering",
    category: "Databases",
    description: "Design reliable production database workflows with observability, recovery, and safe change management.",
    level: "Advanced",
  },
  {
    id: "database-backend-engineering",
    title: "Database + Backend Engineering",
    category: "Databases",
    description: "Connect database design to APIs, services, queues, transactions, and backend reliability.",
    level: "Advanced",
  },

  // =========================
  // CLOUD ENGINEERING — 12 COURSES
  // =========================

  {
    id: "cloud-foundations-providers",
    title: "Cloud Foundations and AWS / Azure / GCP Provider Choices",
    category: "Cloud Engineering",
    description: "Understand cloud service models, shared responsibility, and how to choose between AWS, Azure, and GCP.",
    level: "Beginner",
  },
  {
    id: "cloud-linux-operations",
    title: "Linux for Cloud Operators",
    category: "Cloud Engineering",
    description: "Operate Linux cloud servers, inspect services, manage permissions, and investigate logs safely.",
    level: "Beginner",
  },
  {
    id: "cloud-networking",
    title: "Cloud Networking Fundamentals",
    category: "Cloud Engineering",
    description: "Design VPCs, subnets, routes, security boundaries, and private paths between cloud services.",
    level: "Intermediate",
  },
  {
    id: "cloud-containers",
    title: "Docker and Containers",
    category: "Cloud Engineering",
    description: "Package applications into portable containers and prepare images for reliable cloud delivery.",
    level: "Intermediate",
  },
  {
    id: "cloud-kubernetes",
    title: "Kubernetes Workloads",
    category: "Cloud Engineering",
    description: "Run resilient container workloads with Kubernetes Deployments, Services, health checks, and scaling.",
    level: "Intermediate",
  },
  {
    id: "cloud-cicd",
    title: "CI/CD for Cloud Delivery",
    category: "Cloud Engineering",
    description: "Build automated pipelines that test, scan, deploy, observe, and safely promote cloud services.",
    level: "Intermediate",
  },
  {
    id: "cloud-terraform",
    title: "Terraform and Infrastructure as Code",
    category: "Cloud Engineering",
    description: "Define repeatable infrastructure with Terraform plans, state, modules, and reviewed changes.",
    level: "Advanced",
  },
  {
    id: "cloud-security",
    title: "Cloud Security Foundations",
    category: "Cloud Engineering",
    description: "Apply identity, least privilege, secrets, encryption, audit logging, and defense-in-depth practices.",
    level: "Intermediate",
  },
  {
    id: "cloud-monitoring-logging",
    title: "Monitoring and Logging",
    category: "Cloud Engineering",
    description: "Use metrics, logs, traces, alerts, and service-level signals to operate cloud systems with confidence.",
    level: "Intermediate",
  },
  {
    id: "cloud-dns-https-proxies",
    title: "DNS, HTTPS, and Reverse Proxies",
    category: "Cloud Engineering",
    description: "Trace internet requests through DNS, TLS certificates, reverse proxies, and private application services.",
    level: "Intermediate",
  },
  {
    id: "cloud-load-balancing",
    title: "Load Balancing and High Availability",
    category: "Cloud Engineering",
    description: "Distribute traffic, perform health checks, design failover, and keep services available during failures.",
    level: "Advanced",
  },
  {
    id: "cloud-serverless-databases",
    title: "Serverless and Cloud Databases",
    category: "Cloud Engineering",
    description: "Choose managed databases and serverless functions while balancing scale, cost, latency, and operations.",
    level: "Advanced",
  },

  // =========================
  // DEVOPS — 4 COURSES
  // =========================

  {
    id: "devops-foundations",
    title: "DevOps Foundations",
    category: "DevOps",
    description: "Learn the culture, practices, and automation behind reliable software delivery.",
    level: "Beginner",
  },
  {
    id: "linux-for-devops",
    title: "Linux for DevOps",
    category: "DevOps",
    description: "Use the Linux command line, processes, permissions, and logs with confidence.",
    level: "Beginner",
  },
  {
    id: "ci-cd-pipelines",
    title: "CI/CD Pipelines",
    category: "DevOps",
    description: "Build automated workflows that test, package, and ship applications safely.",
    level: "Intermediate",
  },
  {
    id: "infrastructure-as-code",
    title: "Infrastructure as Code",
    category: "DevOps",
    description: "Manage repeatable infrastructure with declarative configuration and reviewable changes.",
    level: "Advanced",
  },

  // =========================
  // CYBER SECURITY — 20 COURSES
  // =========================

  {
    id: "cybersecurity-fundamentals",
    title: "Cybersecurity Fundamentals: Security goals and the CIA triad",
    category: "Cyber Security",
    description: "Build a practical foundation in threats, risk, defense, and secure behavior.",
    level: "Beginner",
  },
  {
    id: "networking-for-cybersecurity",
    title: "Networking for Cybersecurity",
    category: "Cyber Security",
    description: "Understand the protocols, traffic flows, and network boundaries security teams protect.",
    level: "Beginner",
  },
  {
    id: "linux-security",
    title: "Linux Security",
    category: "Cyber Security",
    description: "Harden Linux systems with safe permissions, services, updates, and audit practices.",
    level: "Intermediate",
  },
  {
    id: "windows-security",
    title: "Windows Security",
    category: "Cyber Security",
    description: "Learn Windows identities, policies, endpoint defenses, and security event review.",
    level: "Intermediate",
  },
  {
    id: "cryptography",
    title: "Cryptography",
    category: "Cyber Security",
    description: "Learn the foundations of hashing, encryption, keys, signatures, and secure protocols.",
    level: "Intermediate",
  },
  {
    id: "identity-access-management",
    title: "Identity & Access Management",
    category: "Cyber Security",
    description: "Design safer authentication, authorization, roles, and least-privilege access.",
    level: "Intermediate",
  },
  {
    id: "web-application-security",
    title: "Web Application Security",
    category: "Cyber Security",
    description: "Protect web applications through secure design, validation, sessions, and defense in depth.",
    level: "Intermediate",
  },
  {
    id: "api-security",
    title: "API Security",
    category: "Cyber Security",
    description: "Secure API identities, authorization, validation, rate limits, and sensitive data flows.",
    level: "Intermediate",
  },
  {
    id: "owasp-top-10",
    title: "OWASP Top 10",
    category: "Cyber Security",
    description: "Recognize common web application risks and learn defensive ways to reduce them.",
    level: "Intermediate",
  },
  {
    id: "ethical-hacking-basics",
    title: "Ethical Hacking",
    category: "Cyber Security",
    description: "Practice authorized security testing, evidence collection, and responsible reporting.",
    level: "Intermediate",
  },
  {
    id: "reconnaissance-osint",
    title: "Reconnaissance & OSINT",
    category: "Cyber Security",
    description: "Gather and verify publicly available information within a clearly authorized scope.",
    level: "Intermediate",
  },
  {
    id: "vulnerability-assessment",
    title: "Vulnerability Assessment",
    category: "Cyber Security",
    description: "Identify, validate, prioritize, and communicate weaknesses in authorized environments.",
    level: "Intermediate",
  },
  {
    id: "penetration-testing",
    title: "Penetration Testing",
    category: "Cyber Security",
    description: "Plan controlled security tests, protect evidence, and report actionable remediation.",
    level: "Advanced",
  },
  {
    id: "network-security",
    title: "Network Security",
    category: "Cyber Security",
    description: "Protect networks with segmentation, firewalls, secure protocols, and monitoring.",
    level: "Intermediate",
  },
  {
    id: "cyber-cloud-security",
    title: "Cloud Security",
    category: "Cyber Security",
    description: "Apply secure identity, configuration, data protection, and monitoring practices in the cloud.",
    level: "Intermediate",
  },
  {
    id: "security-monitoring-siem",
    title: "Security Monitoring & SIEM",
    category: "Cyber Security",
    description: "Collect, correlate, and investigate security signals with monitoring and SIEM workflows.",
    level: "Intermediate",
  },
  {
    id: "incident-response",
    title: "Incident Response",
    category: "Cyber Security",
    description: "Prepare for, contain, investigate, recover from, and learn from security incidents.",
    level: "Intermediate",
  },
  {
    id: "digital-forensics",
    title: "Digital Forensics",
    category: "Cyber Security",
    description: "Preserve evidence, examine digital artifacts, and document defensible findings.",
    level: "Advanced",
  },
  {
    id: "malware-fundamentals",
    title: "Malware Fundamentals",
    category: "Cyber Security",
    description: "Understand malware behaviors, safe analysis boundaries, indicators, and defensive controls.",
    level: "Intermediate",
  },
  {
    id: "ctf-security-labs",
    title: "CTF & Security Labs",
    category: "Cyber Security",
    description: "Build practical security skills through sandboxed capture-the-flag challenges and labs.",
    level: "Beginner",
  },
  {
    id: "advanced-web-exploitation",
    title: "Advanced Web Exploitation",
    category: "Cyber Security",
    description: "Study advanced web attack classes, exploitation chains, and defensive verification in authorized labs.",
    level: "Advanced",
  },
  {
    id: "active-directory-attacks",
    title: "Active Directory Attacks",
    category: "Cyber Security",
    description: "Understand enterprise identity attack paths and detection through controlled Active Directory labs.",
    level: "Advanced",
  },
  {
    id: "privilege-escalation-mastery",
    title: "Privilege Escalation Mastery",
    category: "Cyber Security",
    description: "Find and remediate Linux and Windows privilege-escalation paths through repeatable lab methodology.",
    level: "Advanced",
  },
  {
    id: "post-exploitation-c2",
    title: "Post-Exploitation, Persistence & C2",
    category: "Cyber Security",
    description: "Learn post-compromise concepts, controlled command-and-control exercises, pivoting, and detection.",
    level: "Advanced",
  },
  {
    id: "malware-analysis-reverse-engineering",
    title: "Malware Analysis & Reverse Engineering",
    category: "Cyber Security",
    description: "Analyze binaries and behavior safely, from triage and disassembly to defensive reporting and IOCs.",
    level: "Advanced",
  },
  {
    id: "vulnerability-research-exploit-development",
    title: "Vulnerability Research & Exploit Development",
    category: "Cyber Security",
    description: "Build vulnerability-research skills through fuzzing, memory safety, mitigations, ROP, and CVE reproduction.",
    level: "Advanced",
  },
  {
    id: "advanced-cloud-security",
    title: "Advanced Cloud Security",
    category: "Cyber Security",
    description: "Secure AWS, Azure, GCP, containers, and Kubernetes through identity, configuration, and lab-based analysis.",
    level: "Advanced",
  },
  {
    id: "detection-engineering-threat-hunting",
    title: "Detection Engineering & Threat Hunting",
    category: "Cyber Security",
    description: "Turn attack behavior into telemetry, Sigma detections, forensic hunts, and a red-team/blue-team capstone.",
    level: "Advanced",
  },
  {
    id: "social-engineering-physical-security",
    title: "Social Engineering & Physical Security",
    category: "Cyber Security",
    description: "Design education-first phishing and physical-security awareness exercises with clear ethical boundaries.",
    level: "Intermediate",
  },
  {
    id: "emerging-specialized-security",
    title: "Emerging & Specialized Security Topics",
    category: "Cyber Security",
    description: "Explore AI, mobile, wireless, IoT, embedded, and blockchain security through bounded learning labs.",
    level: "Advanced",
  },

  // =========================
  // MOBILE DEVELOPMENT — 4 COURSES
  // =========================

  {
    id: "mobile-development-foundations",
    title: "Mobile Development Foundations",
    category: "Mobile Development",
    description: "Learn mobile UI structure, navigation, state, and the app development lifecycle.",
    level: "Beginner",
  },
  {
    id: "android-with-kotlin",
    title: "Android with Kotlin",
    category: "Mobile Development",
    description: "Build Android screens and interactions with Kotlin and modern app patterns.",
    level: "Intermediate",
  },
  {
    id: "ios-with-swift",
    title: "iOS with Swift",
    category: "Mobile Development",
    description: "Create iOS interfaces and app logic using Swift and SwiftUI concepts.",
    level: "Intermediate",
  },
  {
    id: "react-native",
    title: "React Native",
    category: "Mobile Development",
    description: "Build cross-platform mobile experiences with React Native components and state.",
    level: "Intermediate",
  },

  // =========================
  // GAME DEVELOPMENT — 4 COURSES
  // =========================

  {
    id: "game-development-foundations",
    title: "Game Development Foundations",
    category: "Game Development",
    description: "Learn the game loop, player input, scenes, assets, and interactive systems.",
    level: "Beginner",
  },
  {
    id: "game-design",
    title: "Game Design Principles",
    category: "Game Development",
    description: "Design engaging game rules, feedback loops, difficulty curves, and player goals.",
    level: "Beginner",
  },
  {
    id: "unity-fundamentals",
    title: "Unity Fundamentals",
    category: "Game Development",
    description: "Explore scenes, game objects, components, prefabs, and scripts in Unity.",
    level: "Intermediate",
  },
  {
    id: "game-programming",
    title: "Game Programming",
    category: "Game Development",
    description: "Program movement, collisions, state machines, and gameplay systems.",
    level: "Intermediate",
  },

  // =========================
  // SYSTEM DESIGN — 4 COURSES
  // =========================

  {
    id: "system-design-foundations",
    title: "System Design Foundations",
    category: "System Design",
    description: "Learn how to break products into reliable services and make clear architecture choices.",
    level: "Intermediate",
  },
  {
    id: "scalability-and-performance",
    title: "Scalability and Performance",
    category: "System Design",
    description: "Design systems that handle growing traffic, data, and latency requirements.",
    level: "Intermediate",
  },
  {
    id: "distributed-systems",
    title: "Distributed Systems",
    category: "System Design",
    description: "Understand coordination, consistency, availability, and failure in distributed services.",
    level: "Advanced",
  },
  {
    id: "api-architecture",
    title: "API Architecture",
    category: "System Design",
    description: "Design maintainable APIs with clear contracts, versioning, security, and observability.",
    level: "Intermediate",
  },
];

// Keep enrollment availability explicit in the catalog. Courses that are not
// listed here remain visible so learners can discover them, but are routed to
// the waitlist instead of opening unfinished lessons.
const OPEN_COURSE_IDS = new Set([
  "python",
  "javascript",
  "java",
  "csharp",
  "cpp",
  "c-programming",
  "game-engine",
  "cybersecurity-fundamentals",
]);

const consolidatedCategories = new Set([
  "Developer Tools",
  "AI Tools",
  "Databases",
  "DevOps",
  "Mobile Development",
  "Game Development",
  "System Design",
]);
const consolidatedByCategory = new Map();
courseConsolidation.courses.forEach((course) => {
  const categoryCourses = consolidatedByCategory.get(course.category) || [];
  categoryCourses.push({
    ...course,
    lessons: Array.isArray(course.lessons) ? course.lessons.length : Number(course.lessons) || 0,
  });
  consolidatedByCategory.set(course.category, categoryCourses);
});
const emittedCategories = new Set();
const catalogSource = courses.flatMap((course) => {
  if (!consolidatedCategories.has(course.category)) return [course];
  if (emittedCategories.has(course.category)) return [];
  emittedCategories.add(course.category);
  return consolidatedByCategory.get(course.category) || [];
});

const courseCatalog = catalogSource.map((course) => ({
  ...course,
  enrollmentStatus: OPEN_COURSE_IDS.has(course.id) ? "open" : "coming-soon",
}));

export { courseConsolidation };
export default courseCatalog;
