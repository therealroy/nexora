using AutoJobAgent.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Serilog;

namespace AutoJobAgent.Infrastructure.Persistence;

public static class MarketplaceAndInterviewSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db)
    {
        try
        {
            // 1. Seed Project Categories if empty
            if (!await db.ProjectCategories.AnyAsync())
            {
                var catSchool = new ProjectCategory
                {
                    Name = "School & Science Projects",
                    Slug = "school-projects",
                    Description = "Science fair models, physics & chemistry simulation kits, and junior coding projects.",
                    IconName = "BookOpen",
                    DisplayOrder = 1,
                    IsActive = true
                };
                var catCollege = new ProjectCategory
                {
                    Name = "College & University Projects",
                    Slug = "college-projects",
                    Description = "Academic semester mini & major projects with reports, documentation, and source code.",
                    IconName = "GraduationCap",
                    DisplayOrder = 2,
                    IsActive = true
                };
                var catEngineering = new ProjectCategory
                {
                    Name = "Engineering Projects",
                    Slug = "engineering-projects",
                    Description = "Full stack web apps, mobile apps, AI/ML models, IoT systems, and cloud-native solutions.",
                    IconName = "Code2",
                    DisplayOrder = 3,
                    IsActive = true
                };
                var catFinalYear = new ProjectCategory
                {
                    Name = "Final Year Projects",
                    Slug = "final-year-projects",
                    Description = "Comprehensive industry-grade capstone projects with IEEE papers, reports, PPTs, and video demos.",
                    IconName = "Award",
                    DisplayOrder = 4,
                    IsActive = true
                };

                db.ProjectCategories.AddRange(catSchool, catCollege, catEngineering, catFinalYear);
                await db.SaveChangesAsync();

                // Seed Projects
                var proj1 = new ProjectProduct
                {
                    Title = "AI-Driven Healthcare Diagnostic & Appointment Automation Platform",
                    Subtitle = "Full-Stack AI diagnosis system with doctor booking, report analyzer & automated WhatsApp alerts",
                    Slug = "ai-healthcare-diagnostic-platform",
                    CategoryId = catEngineering.Id,
                    PriceInInr = 499.00m,
                    OriginalPriceInInr = 1499.00m,
                    IsFree = false,
                    BadgeText = "Best Seller",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80",
                    DemoVideoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    Technologies = "React, Node.js, Python, OpenCV, FastAPI, MongoDB, Cashfree",
                    OverviewDescription = "A complete enterprise-grade telemedicine and AI diagnostic portal designed for Final Year engineering and MCA students. Features real-time symptom detection, appointment scheduling, and automated prescription generation.",
                    FeaturesList = "AI Disease Predictor\nDoctor Consultation Video Room\nPrescription PDF Generator\nSMS & WhatsApp Reminders\nAdmin Analytics Dashboard",
                    SystemRequirements = "Node.js 18+, Python 3.10+, 4GB RAM, VS Code",
                    DeliverablesIncluded = "Full Source Code (.ZIP)\nProject Synopsis & 65-page IEEE Format Report (.DOCX & .PDF)\nProject Presentation Slides (.PPTX)\nDatabase SQL Dump & Seed Script\nStep-by-step 15-minute Setup Video",
                    DifficultyLevel = "Intermediate",
                    Rating = 4.9,
                    PurchaseCount = 184,
                    IsPublished = true,
                    IsFeatured = true
                };

                proj1.Resources.Add(new ProjectResource
                {
                    ResourceName = "Complete Source Code (Frontend + Backend)",
                    ResourceType = "Source Code (ZIP)",
                    FileUrl = "https://raw.githubusercontent.com/autojobagent/releases/main/deliverables/healthcare-source.zip",
                    FileSize = "48.2 MB",
                    IsPreviewAllowed = false,
                    SortOrder = 1
                });
                proj1.Resources.Add(new ProjectResource
                {
                    ResourceName = "IEEE Format Project Report (65 Pages)",
                    ResourceType = "Project Report (PDF)",
                    FileUrl = "https://raw.githubusercontent.com/autojobagent/releases/main/deliverables/healthcare-report-preview.pdf",
                    FileSize = "4.6 MB",
                    IsPreviewAllowed = true,
                    SortOrder = 2
                });
                proj1.Resources.Add(new ProjectResource
                {
                    ResourceName = "Final Presentation & Defense Slides",
                    ResourceType = "PPT Slides",
                    FileUrl = "https://raw.githubusercontent.com/autojobagent/releases/main/deliverables/healthcare-slides.pptx",
                    FileSize = "12.8 MB",
                    IsPreviewAllowed = false,
                    SortOrder = 3
                });

                var proj2 = new ProjectProduct
                {
                    Title = "Smart IoT Home Automation & Energy Monitoring Hub",
                    Subtitle = "Arduino / ESP32 powered smart meter with mobile app control and anomaly alerts",
                    Slug = "iot-smart-home-energy-hub",
                    CategoryId = catCollege.Id,
                    PriceInInr = 299.00m,
                    OriginalPriceInInr = 999.00m,
                    IsFree = false,
                    BadgeText = "Top Rated",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1558002038-1055907df827?w=800&auto=format&fit=crop&q=80",
                    DemoVideoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    Technologies = "ESP32, C++, React Native, Firebase, MQTT",
                    OverviewDescription = "A complete hardware + software IoT architecture that reads voltage and current sensor telemetry in real time and charts electricity consumption to prevent surges.",
                    FeaturesList = "Live Telemetry Dashboard\nSurge Alert Engine\nRelay Switch Control\nWeekly Consumption Forecast",
                    SystemRequirements = "Arduino IDE, ESP32 Board, ACS712 Sensor, Mobile Device",
                    DeliverablesIncluded = "Circuit Diagrams & Schematics (.PNG & Proteus)\nESP32 C++ Firmware Source Code\nReact Native Companion App\nComplete Project Black Book (.PDF)",
                    DifficultyLevel = "Intermediate",
                    Rating = 4.8,
                    PurchaseCount = 98,
                    IsPublished = true,
                    IsFeatured = true
                };

                var proj3 = new ProjectProduct
                {
                    Title = "Solar Tracker & Eco Clean Energy Demonstration Kit",
                    Subtitle = "Dual-axis solar tracking simulator model for science exhibition and school science fairs",
                    Slug = "solar-tracker-science-fair-model",
                    CategoryId = catSchool.Id,
                    PriceInInr = 0m,
                    OriginalPriceInInr = 499.00m,
                    IsFree = true,
                    BadgeText = "Free Resource",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80",
                    DemoVideoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    Technologies = "LDR Sensors, Microcontroller, Servo Motors",
                    OverviewDescription = "An educational starter project demonstrating phototropic energy optimization using dual servo motors and quad light sensors.",
                    FeaturesList = "Dual-Axis Tracking Mechanism\nPower Efficiency Comparator\nInteractive Science Display Chart",
                    SystemRequirements = "Basic Breadboard, Microcontroller, Servos",
                    DeliverablesIncluded = "Wiring Diagrams (.PDF)\nCode Snippet (.INO)\nExhibition Banner Template (.PSD/.PDF)\nViva / Q&A Cheatsheet",
                    DifficultyLevel = "Beginner",
                    Rating = 5.0,
                    PurchaseCount = 312,
                    IsPublished = true,
                    IsFeatured = false
                };

                db.ProjectProducts.AddRange(proj1, proj2, proj3);
                await db.SaveChangesAsync();
            }

            // 2. Seed Interview Companies & Experiences if empty
            if (!await db.InterviewCompanies.AnyAsync())
            {
                var compGoogle = new InterviewCompany
                {
                    Name = "Google",
                    Slug = "google",
                    LogoUrl = "https://www.gstatic.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png",
                    Industry = "Big Tech / Search & Cloud",
                    Website = "https://careers.google.com",
                    Description = "Google LLC is an American multinational technology company focusing on artificial intelligence, search engine technology, online advertising, cloud computing, computer software, quantum computing, and consumer electronics."
                };

                var compMicrosoft = new InterviewCompany
                {
                    Name = "Microsoft",
                    Slug = "microsoft",
                    LogoUrl = "https://img-prod-cms-rt-microsoft-com.akamaized.net/cms/api/am/imageFileData/RE1Mu3b?ver=5c31",
                    Industry = "Enterprise Software & Cloud",
                    Website = "https://careers.microsoft.com",
                    Description = "Microsoft Corporation produces computer software, consumer electronics, personal computers, and related services, including Azure, Windows, and Office 365."
                };

                var compAmazon = new InterviewCompany
                {
                    Name = "Amazon",
                    Slug = "amazon",
                    LogoUrl = "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg",
                    Industry = "E-Commerce & AWS Cloud",
                    Website = "https://amazon.jobs",
                    Description = "Amazon focuses on e-commerce, cloud computing, online advertising, digital streaming, and artificial intelligence with high emphasis on Leadership Principles."
                };

                var compTcs = new InterviewCompany
                {
                    Name = "Tata Consultancy Services (TCS)",
                    Slug = "tcs",
                    LogoUrl = "https://upload.wikimedia.org/wikipedia/commons/b/b1/Tata_Consultancy_Services_Logo.svg",
                    Industry = "IT Services & Consulting",
                    Website = "https://www.tcs.com/careers",
                    Description = "TCS is an Indian multinational information technology services and consulting company headquartered in Mumbai, India."
                };

                db.InterviewCompanies.AddRange(compGoogle, compMicrosoft, compAmazon, compTcs);
                await db.SaveChangesAsync();

                // Seed Experiences
                var expGoogle = new InterviewExperience
                {
                    Title = "Google L4 / SDE-2 Software Engineer Interview Experience (Offered)",
                    CompanyId = compGoogle.Id,
                    RoleTitle = "Software Engineer (SDE-2 / L4)",
                    Location = "Bangalore / Hyderabad, India",
                    ExperienceLevel = "3-5 yrs",
                    DifficultyLevel = "Hard",
                    Verdict = "Offered",
                    OfferedCompensation = "₹48 LPA (Base ₹32L + Stocks + Bonus)",
                    InterviewDate = DateTime.UtcNow.AddDays(-14),
                    Overview = "Applied via employee referral. The entire process consisted of 1 Online Screening Assessment followed by 4 virtual on-site rounds (3 Data Structures & Algorithms + 1 Googleyness & Leadership round). Overall, interviewers were collaborative and guided whenever I got stuck.",
                    CandidateTips = "1. Focus deeply on Tree/Graph traversals, Dynamic Programming, and Topological Sort.\n2. Always state time and space complexity before writing single line of code.\n3. In Googleyness, use the STAR format and show genuine empathy, conflict resolution, and bias for action.",
                    KeyTakeaways = "Google values optimal algorithmic complexity and code hygiene. Don't rush to code; spend the first 8-10 minutes clarifying edge cases.",
                    IsPremium = false,
                    PriceInInr = 0,
                    PreviewSnippet = "Detailed breakdown of 4 virtual rounds covering Graph coloring, LRU caching with TTL, and Googleyness STAR answers.",
                    CandidateDisplayName = "Senior Backend Engineer @ Tier 1",
                    ModerationStatus = "Approved",
                    IsPublished = true,
                    IsFeatured = true,
                    ViewCount = 1420
                };

                expGoogle.Rounds.Add(new InterviewRound
                {
                    RoundNumber = 1,
                    RoundName = "Round 1: Screening Coding Assessment (45 mins)",
                    RoundType = "Technical",
                    DurationMinutes = "45 mins",
                    Difficulty = "Medium",
                    Description = "Focus on Graph cycles and dependency resolution.",
                    QuestionsAsked = "Given N software packages with interdependencies, determine if all packages can be installed without deadlock, and output a valid build order.\n(Follow-up: What if duplicate dependencies exist with differing version requirements?)",
                    SolutionsOrTips = "Solved using Kahn's Algorithm (Topological Sort with BFS indegree tracking). Time Complexity: O(V + E)."
                });

                expGoogle.Rounds.Add(new InterviewRound
                {
                    RoundNumber = 2,
                    RoundName = "Round 2: Advanced Data Structures & Concurrency (45 mins)",
                    RoundType = "Technical",
                    DurationMinutes = "45 mins",
                    Difficulty = "Hard",
                    Description = "Design an In-Memory Cache with Least Recently Used eviction policy and expiring TTL keys.",
                    QuestionsAsked = "Implement a high-throughput LRU Cache with TTL where expired keys are removed both lazily and actively by background sweeping without locking the main read path.",
                    SolutionsOrTips = "Used Doubly Linked List + ConcurrentHashMap combined with a Min-Heap ordered by expiry timestamp."
                });

                expGoogle.Rounds.Add(new InterviewRound
                {
                    RoundNumber = 3,
                    RoundName = "Round 3: Googleyness & Behavioral Leadership (45 mins)",
                    RoundType = "HR / Behavioral",
                    DurationMinutes = "45 mins",
                    Difficulty = "Medium",
                    Description = "Scenario-based questions evaluating team dynamics, disagreement with leadership, and ambiguity.",
                    QuestionsAsked = "Tell me about a time when you received contradictory requirements from product and engineering. How did you resolve the conflict without slipping the delivery date?",
                    SolutionsOrTips = "Utilized the STAR methodology, focused on customer impact, data-driven compromise, and post-mortem learnings."
                });

                var expAmazon = new InterviewExperience
                {
                    Title = "Amazon SDE-1 Off-Campus Fresher Interview Experience (Offered)",
                    CompanyId = compAmazon.Id,
                    RoleTitle = "Software Development Engineer 1 (SDE-1)",
                    Location = "Hyderabad, India",
                    ExperienceLevel = "Fresher (0-1 yrs)",
                    DifficultyLevel = "Medium",
                    Verdict = "Offered",
                    OfferedCompensation = "₹22 LPA (₹16L Base + Joining Bonus)",
                    InterviewDate = DateTime.UtcNow.AddDays(-28),
                    Overview = "Selected through Amazon Wow / 6-Month Intern Conversion. Included 1 Online Assessment on HackerRank followed by 3 rounds of technical interviews emphasizing Amazon's 16 Leadership Principles.",
                    CandidateTips = "Prepare 2 unique real-world projects with deep understanding of trade-offs. Memorize how to relate your answers to 'Customer Obsession' and 'Deliver Results'.",
                    KeyTakeaways = "Amazon interviewers ask 15 minutes of LP questions at the beginning of EVERY technical round. Don't overlook behavioral answers.",
                    IsPremium = true,
                    PriceInInr = 49.00m,
                    PreviewSnippet = "Complete round questions on Binary Tree Right View, 0/1 Knapsack variation, and real LP scenarios with exact answers.",
                    CandidateDisplayName = "SDE Intern @ Amazon",
                    ModerationStatus = "Approved",
                    IsPublished = true,
                    IsFeatured = true,
                    ViewCount = 890
                };

                expAmazon.Rounds.Add(new InterviewRound
                {
                    RoundNumber = 1,
                    RoundName = "Round 1: Problem Solving & Binary Trees (60 mins)",
                    RoundType = "Technical",
                    DurationMinutes = "60 mins",
                    Difficulty = "Medium",
                    Description = "15 mins LP questions + 40 mins live coding on Amazon Chime.",
                    QuestionsAsked = "1. LP: Tell me about a time when you took calculated risk to hit a deadline.\n2. Coding: Binary Tree Vertical Order Traversal and Boundary Traversal.",
                    SolutionsOrTips = "Used Breadth-First Search with horizontal distance map. Time complexity O(N log N) or O(N) with min/max tracking."
                });

                db.InterviewExperiences.AddRange(expGoogle, expAmazon);

                // Seed Question Sets
                var qSetTech = new InterviewQuestionSet
                {
                    Title = "Top 50 Most Frequently Asked DSA & System Design Interview Questions",
                    Subtitle = "Curated question set asked at Google, Microsoft, Amazon & Meta in 2026",
                    CompanyId = compGoogle.Id,
                    TargetRole = "Software Engineer / SDE-1 & SDE-2",
                    Category = "Technical",
                    Difficulty = "Intermediate",
                    TotalQuestions = 4,
                    IsPremium = false,
                    PriceInInr = 0,
                    IsPublished = true,
                    IsFeatured = true
                };

                qSetTech.Questions.Add(new InterviewQuestionItem
                {
                    QuestionNumber = 1,
                    QuestionText = "How do you detect and remove a cycle in a singly linked list in O(N) time and O(1) space?",
                    QuestionType = "Coding",
                    AnswerAndExplanation = "Use Floyd's Cycle Detection Algorithm (Slow & Fast Pointers). When they meet, reset slow to head and move both one step at a time to find the start of the cycle.",
                    CodeSnippet = "ListNode* detectCycle(ListNode* head) {\n    ListNode *slow = head, *fast = head;\n    while (fast && fast->next) {\n        slow = slow->next;\n        fast = fast->next->next;\n        if (slow == fast) {\n            slow = head;\n            while (slow != fast) {\n                slow = slow->next;\n                fast = fast->next;\n            }\n            return slow;\n        }\n    }\n    return nullptr;\n}",
                    InterviewerTips = "Be ready to explain the mathematical proof (2(F + a) = F + nC + a) why slow and fast pointers converge at the entry node.",
                    Difficulty = "Medium",
                    IsPreviewAllowed = true
                });

                qSetTech.Questions.Add(new InterviewQuestionItem
                {
                    QuestionNumber = 2,
                    QuestionText = "Explain the difference between optimistic and pessimistic locking in database transactions, and when would you choose which?",
                    QuestionType = "Descriptive",
                    AnswerAndExplanation = "Optimistic locking assumes collisions are rare and verifies record version timestamps before committing updates. Pessimistic locking acquires row or table locks immediately via SELECT ... FOR UPDATE. Use optimistic locking for high-read, low-write e-commerce catalogs, and pessimistic locking for inventory counters or bank transactions.",
                    InterviewerTips = "Mention write skew, deadlock prevention, and database isolation levels (Serializable vs Read Committed).",
                    Difficulty = "Intermediate",
                    IsPreviewAllowed = true
                });

                var qSetHr = new InterviewQuestionSet
                {
                    Title = "FAANG & Top MNC HR / Behavioral Mastery: 30 Winning Answers",
                    Subtitle = "Exact STAR framework model answers for difficult situational questions",
                    CompanyId = compAmazon.Id,
                    TargetRole = "All Engineering & Product Roles",
                    Category = "HR",
                    Difficulty = "Beginner",
                    TotalQuestions = 2,
                    IsPremium = true,
                    PriceInInr = 49.00m,
                    IsPublished = true,
                    IsFeatured = true
                };

                qSetHr.Questions.Add(new InterviewQuestionItem
                {
                    QuestionNumber = 1,
                    QuestionText = "Why should we hire you over other qualified candidates who applied for this role?",
                    QuestionType = "Descriptive",
                    AnswerAndExplanation = "The ideal answer connects your technical competency directly with the team's immediate goals. State your unique blend of hands-on execution speed, cross-functional communication, and your proven track record of delivering end-to-end features with zero regressions.",
                    InterviewerTips = "Never speak negatively of other candidates. Emphasize self-sufficiency and hunger to learn.",
                    Difficulty = "Beginner",
                    IsPreviewAllowed = true
                });

                db.InterviewQuestionSets.AddRange(qSetTech, qSetHr);
                await db.SaveChangesAsync();
            }

            // 3. Seed Support Categories & Initial Setting
            if (!await db.SupportCategories.AnyAsync())
            {
                var cats = new List<SupportCategory>
                {
                    new() { Name = "Technical Issue", Slug = "technical-issue", Description = "Bugs, login issues, sync failures, or website display problems.", IconName = "Cpu", DisplayOrder = 1, IsActive = true },
                    new() { Name = "Payment & Billing", Slug = "payment-issue", Description = "Transactions, Cashfree payments, invoices, and refunds.", IconName = "CreditCard", DisplayOrder = 2, IsActive = true },
                    new() { Name = "Job Automation & Sync", Slug = "job-automation", Description = "Auto-apply rate limits, connector credentials, and queue status.", IconName = "Bot", DisplayOrder = 3, IsActive = true },
                    new() { Name = "Account & Profile", Slug = "account-issue", Description = "Password resets, email verification, and profile management.", IconName = "User", DisplayOrder = 4, IsActive = true },
                    new() { Name = "Projects & Products", Slug = "project-issue", Description = "Deliverable download links, source code archives, and project guides.", IconName = "FolderKanban", DisplayOrder = 5, IsActive = true },
                    new() { Name = "Interview Preparation", Slug = "interview-prep", Description = "Company questions, prep modules, and practice assistance.", IconName = "MessagesSquare", DisplayOrder = 6, IsActive = true },
                    new() { Name = "General Inquiry", Slug = "general-inquiry", Description = "Other inquiries, feedback, and enterprise inquiries.", IconName = "HelpCircle", DisplayOrder = 7, IsActive = true },
                };
                db.SupportCategories.AddRange(cats);

                var settings = new List<SupportSetting>
                {
                    new() { Key = "MaxAttachmentSizeMb", Value = "15", Description = "Maximum attachment file size in MB." },
                    new() { Key = "AllowedAttachmentExtensions", Value = ".jpg,.jpeg,.png,.pdf,.zip", Description = "Allowed file extensions for ticket attachments." },
                    new() { Key = "DefaultSupportEmail", Value = "support@nexora-ai.com", Description = "Notification email recipient for new support tickets." },
                    new() { Key = "AutoReplyAcknowledgement", Value = "Thank you for reaching out to NEXORA AI Helpdesk. A support specialist has been assigned to your ticket.", Description = "Automated greeting sent on ticket creation." }
                };
                db.SupportSettings.AddRange(settings);

                // Add a sample ticket for preview
                var sampleTicket = new SupportTicket
                {
                    TicketId = "TICK-20261118-INIT",
                    UserId = "system",
                    UserEmail = "candidate@example.com",
                    UserName = "Subrata Roy",
                    Subject = "Assistance with Indeed & LinkedIn Auto-Sync Credential Refresh",
                    CategoryName = "Job Automation & Sync",
                    Priority = "High",
                    Status = "In Progress",
                    LastRepliedAt = DateTime.UtcNow.AddHours(-1),
                    LastRepliedByRole = "Admin",
                    UnreadForUser = true,
                    UnreadForAdmin = false,
                    CreatedAt = DateTime.UtcNow.AddHours(-4)
                };

                sampleTicket.Messages.Add(new SupportMessage
                {
                    SenderId = "system",
                    SenderName = "Subrata Roy",
                    SenderEmail = "candidate@example.com",
                    SenderRole = "User",
                    Message = "Hi Support Team, my Indeed connector recently showed a token expiration warning during the 11:00 AM scheduled sync cycle. Could you please check if the token refresh mechanism has executed?",
                    CreatedAt = DateTime.UtcNow.AddHours(-4),
                    IsRead = true
                });

                sampleTicket.Messages.Add(new SupportMessage
                {
                    SenderId = "admin",
                    SenderName = "NEXORA AI Support",
                    SenderEmail = "support@nexora-ai.com",
                    SenderRole = "Admin",
                    Message = "Hello Subrata! We checked the telemetry logs for your account. The Indeed OAuth token was successfully regenerated at 11:05 AM and your scheduled application queue is active with 0 pending errors.",
                    CreatedAt = DateTime.UtcNow.AddHours(-1),
                    IsRead = false
                });

                sampleTicket.InternalNotes.Add(new SupportInternalNote
                {
                    StaffUserId = "admin",
                    StaffName = "Admin Lead",
                    NoteText = "Confirmed token refresh in SystemLogs. Connector health is 100%.",
                    CreatedAt = DateTime.UtcNow.AddHours(-1)
                });

                db.SupportTickets.Add(sampleTicket);
                await db.SaveChangesAsync();
            }

            // Seed Purchase Transactions for Earnings & Ledger
            if (!await db.ProjectPurchases.AnyAsync())
            {
                var sampleProject = await db.ProjectProducts.FirstOrDefaultAsync();
                var samplePrep = await db.JobPreparationPackages.FirstOrDefaultAsync();
                var sampleExp = await db.InterviewExperiences.FirstOrDefaultAsync();
                var sampleQs = await db.InterviewQuestionSets.FirstOrDefaultAsync();

                // Ensure candidate profiles exist for realistic earnings ledger
                var candidates = new List<(string Id, string Name, string Email, string Phone)>
                {
                    ("cand_subrata", "Subrata Roy", "roy417996@gmail.com", "+91 98765 43210"),
                    ("cand_priya", "Priya Sharma", "priya.sharma@example.com", "+91 98123 45678"),
                    ("cand_rahul", "Rahul Verma", "rahul.verma@example.com", "+91 97234 56789"),
                    ("cand_ananya", "Ananya Deshmukh", "ananya.d@example.com", "+91 96345 67890"),
                    ("cand_vikram", "Vikram Patel", "vikram.patel@example.com", "+91 95456 78901"),
                    ("cand_sneha", "Sneha Nair", "sneha.nair@example.com", "+91 94567 89012")
                };

                foreach (var c in candidates)
                {
                    if (!await db.UserProfiles.AnyAsync(u => u.UserId == c.Id))
                    {
                        db.UserProfiles.Add(new UserProfile
                        {
                            UserId = c.Id,
                            FullName = c.Name,
                            Email = c.Email,
                            Phone = c.Phone,
                            CurrentLocation = "Bengaluru, India",
                            TotalExperienceYears = 4
                        });
                    }
                }
                await db.SaveChangesAsync();

                if (sampleProject != null)
                {
                    db.ProjectPurchases.AddRange(
                        new ProjectPurchase
                        {
                            UserId = "cand_subrata",
                            ProjectId = sampleProject.Id,
                            AmountPaid = sampleProject.PriceInInr > 0 ? sampleProject.PriceInInr : 499,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-PRJ-8910",
                            PaymentTransactionId = "cf_txn_98240182",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-2).AddHours(3)
                        },
                        new ProjectPurchase
                        {
                            UserId = "cand_priya",
                            ProjectId = sampleProject.Id,
                            AmountPaid = sampleProject.PriceInInr > 0 ? sampleProject.PriceInInr : 499,
                            Currency = "INR",
                            PaymentGateway = "Razorpay",
                            PaymentOrderId = "ORD-202611-PRJ-8911",
                            PaymentTransactionId = "pay_rzp_47192841",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-1).AddHours(5)
                        },
                        new ProjectPurchase
                        {
                            UserId = "cand_ananya",
                            ProjectId = sampleProject.Id,
                            AmountPaid = 799,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-PRJ-8912",
                            PaymentTransactionId = "cf_txn_99214710",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddHours(-6)
                        }
                    );
                }

                if (samplePrep != null)
                {
                    db.PreparationPurchases.AddRange(
                        new PreparationPurchase
                        {
                            UserId = "cand_subrata",
                            PackageId = samplePrep.Id,
                            AmountPaid = samplePrep.PriceInInr > 0 ? samplePrep.PriceInInr : 99,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-PREP-3021",
                            PaymentTransactionId = "cf_txn_77192041",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-3).AddHours(2)
                        },
                        new PreparationPurchase
                        {
                            UserId = "cand_rahul",
                            PackageId = samplePrep.Id,
                            AmountPaid = 79,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-PREP-3022",
                            PaymentTransactionId = "cf_txn_78201940",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-1).AddHours(2)
                        },
                        new PreparationPurchase
                        {
                            UserId = "cand_vikram",
                            PackageId = samplePrep.Id,
                            AmountPaid = 99,
                            Currency = "INR",
                            PaymentGateway = "Razorpay",
                            PaymentOrderId = "ORD-202611-PREP-3023",
                            PaymentTransactionId = "pay_rzp_89102451",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddHours(-4)
                        }
                    );
                }

                if (sampleExp != null)
                {
                    db.InterviewPurchases.AddRange(
                        new InterviewPurchase
                        {
                            UserId = "cand_subrata",
                            ExperienceId = sampleExp.Id,
                            AmountPaid = sampleExp.PriceInInr > 0 ? sampleExp.PriceInInr : 79,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-INTV-5180",
                            PaymentTransactionId = "cf_txn_55102941",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-2).AddHours(6)
                        },
                        new InterviewPurchase
                        {
                            UserId = "cand_rahul",
                            ExperienceId = sampleExp.Id,
                            AmountPaid = 49,
                            Currency = "INR",
                            PaymentGateway = "UPI",
                            PaymentOrderId = "ORD-202611-INTV-5181",
                            PaymentTransactionId = "upi_tx_49102847",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddHours(-8)
                        }
                    );
                }

                if (sampleQs != null)
                {
                    db.InterviewPurchases.AddRange(
                        new InterviewPurchase
                        {
                            UserId = "cand_priya",
                            QuestionSetId = sampleQs.Id,
                            AmountPaid = sampleQs.PriceInInr > 0 ? sampleQs.PriceInInr : 49,
                            Currency = "INR",
                            PaymentGateway = "Cashfree",
                            PaymentOrderId = "ORD-202611-QSET-6190",
                            PaymentTransactionId = "cf_txn_66192840",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddDays(-1).AddHours(8)
                        },
                        new InterviewPurchase
                        {
                            UserId = "cand_sneha",
                            QuestionSetId = sampleQs.Id,
                            AmountPaid = 49,
                            Currency = "INR",
                            PaymentGateway = "Razorpay",
                            PaymentOrderId = "ORD-202611-QSET-6191",
                            PaymentTransactionId = "pay_rzp_33109481",
                            PaymentStatus = "SUCCESS",
                            PurchasedAt = DateTime.UtcNow.AddHours(-2)
                        }
                    );
                }

                await db.SaveChangesAsync();
            }
        }
        catch (Exception ex)
        {
            Log.Warning(ex, "Marketplace & Interview seeding warning: {Message}", ex.Message);
        }
    }
}

