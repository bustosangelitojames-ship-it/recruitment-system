-- Seed Data for Navy Reserve Recruitment System

-- 1. Statuses (Strictly in the required sequence)
INSERT INTO public.lookup_statuses (id, label, stage_order, category, badge_color, is_terminal, requires_reason) VALUES
('new_application', 'New Application', 1, 'initial', 'neutral', false, false),
('for_screening', 'For Screening', 2, 'in_progress', 'blue', false, false),
('for_clarification', 'For Clarification', 3, 'in_progress', 'amber', false, false),
('shortlisted', 'Shortlisted', 4, 'in_progress', 'blue', false, false),
('for_interview_scheduling', 'For Interview Scheduling', 5, 'in_progress', 'blue', false, false),
('initial_interview_scheduled', 'Initial Interview Scheduled', 6, 'in_progress', 'blue', false, false),
('for_second_interview', 'For Second Interview', 7, 'in_progress', 'blue', false, false),
('for_final_interview', 'For Final Interview', 8, 'in_progress', 'blue', false, false),
('for_endorsement', 'For Endorsement', 9, 'positive', 'green', false, false),
('on_hold', 'On Hold', 10, 'hold', 'amber', false, true),
('not_proceeding', 'Not Proceeding', 11, 'negative', 'red', true, true),
('withdrawn', 'Withdrawn', 12, 'negative', 'gray', true, true),
('process_completed', 'Process Completed', 13, 'completed', 'green', true, false)
ON CONFLICT (id) DO UPDATE SET 
    label = EXCLUDED.label,
    stage_order = EXCLUDED.stage_order,
    category = EXCLUDED.category,
    badge_color = EXCLUDED.badge_color,
    is_terminal = EXCLUDED.is_terminal,
    requires_reason = EXCLUDED.requires_reason;

-- 2. Philippine Provinces and Major Regions
INSERT INTO public.lookup_provinces (id, name, region) VALUES
('ncr_manila', 'Metro Manila - City of Manila', 'NCR'),
('ncr_quezon', 'Metro Manila - Quezon City', 'NCR'),
('ncr_taguig', 'Metro Manila - Taguig City / BGC', 'NCR'),
('ncr_pasig', 'Metro Manila - Pasig City', 'NCR'),
('ncr_makati', 'Metro Manila - Makati City', 'NCR'),
('ncr_pasay', 'Metro Manila - Pasay City', 'NCR'),
('ncr_paranaque', 'Metro Manila - Parañaque City', 'NCR'),
('ncr_muntinlupa', 'Metro Manila - Muntinlupa City', 'NCR'),
('ncr_laspinas', 'Metro Manila - Las Piñas City', 'NCR'),
('ncr_caloocan', 'Metro Manila - Caloocan City', 'NCR'),
('ncr_marikina', 'Metro Manila - Marikina City', 'NCR'),
('ncr_valenzuela', 'Metro Manila - Valenzuela City', 'NCR'),
('cavite', 'Cavite (Sangley Point / Imus / Bacoor)', 'Region IV-A (CALABARZON)'),
('laguna', 'Laguna (Santa Rosa / Calamba / San Pedro)', 'Region IV-A (CALABARZON)'),
('batangas', 'Batangas (Batangas City / Lipa / Bauan)', 'Region IV-A (CALABARZON)'),
('rizal', 'Rizal (Antipolo / Taytay / Cainta)', 'Region IV-A (CALABARZON)'),
('quezon_prov', 'Quezon Province (Lucena / Tayabas)', 'Region IV-A (CALABARZON)'),
('bataan', 'Bataan (Mariveles / Balanga)', 'Region III (Central Luzon)'),
('zambales', 'Zambales (Subic Bay / Olongapo)', 'Region III (Central Luzon)'),
('pampanga', 'Pampanga (Clark / San Fernando / Angeles)', 'Region III (Central Luzon)'),
('bulacan', 'Bulacan (Malolos / Meycauayan / San Jose del Monte)', 'Region III (Central Luzon)'),
('nueva_ecija', 'Nueva Ecija (Cabanatuan / Palayan)', 'Region III (Central Luzon)'),
('tarlac', 'Tarlac (Tarlac City / Capas)', 'Region III (Central Luzon)'),
('pangasinan', 'Pangasinan (Dagupan / Lingayen)', 'Region I (Ilocos)'),
('la_union', 'La Union (San Fernando / Poro Point)', 'Region I (Ilocos)'),
('ilocos_norte', 'Ilocos Norte (Laoag)', 'Region I (Ilocos)'),
('ilocos_sur', 'Ilocos Sur (Vigan)', 'Region I (Ilocos)'),
('cagayan', 'Cagayan (Tuguegarao / Aparri)', 'Region II (Cagayan Valley)'),
('isabela', 'Isabela (Ilagan / Cauayan)', 'Region II (Cagayan Valley)'),
('albay', 'Albay (Legazpi)', 'Region V (Bicol)'),
('camarines_sur', 'Camarines Sur (Naga)', 'Region V (Bicol)'),
('cebu', 'Cebu (Cebu City / Mandaue / Lapu-Lapu)', 'Region VII (Central Visayas)'),
('bohol', 'Bohol (Tagbilaran)', 'Region VII (Central Visayas)'),
('iloilo', 'Iloilo (Iloilo City)', 'Region VI (Western Visayas)'),
('negros_occidental', 'Negros Occidental (Bacolod)', 'Region VI (Western Visayas)'),
('leyte', 'Leyte (Tacloban / Ormoc)', 'Region VIII (Eastern Visayas)'),
('zamboanga_del_sur', 'Zamboanga del Sur (Zamboanga City)', 'Region IX (Zamboanga Peninsula)'),
('misamis_oriental', 'Misamis Oriental (Cagayan de Oro)', 'Region X (Northern Mindanao)'),
('davao_del_sur', 'Davao del Sur (Davao City)', 'Region XI (Davao Region)'),
('south_cotabato', 'South Cotabato (General Santos)', 'Region XII (SOCCSKSARGEN)'),
('palawan', 'Palawan (Puerto Princesa)', 'Region IV-B (MIMAROPA)'),
('benguet', 'Benguet (Baguio City)', 'CAR')
ON CONFLICT (id) DO NOTHING;

-- 3. Skills and Specializations
INSERT INTO public.lookup_skills (id, name, category) VALUES
('maritime_ops', 'Maritime Navigation & Vessel Operations', 'Operations'),
('it_cybersecurity', 'Information Technology & Cybersecurity', 'Technical'),
('comms_signals', 'Communications, Radio & Signals', 'Operations'),
('mechanical_eng', 'Marine & Mechanical Engineering', 'Engineering'),
('electrical_eng', 'Electrical & Electronics Engineering', 'Engineering'),
('medical_nursing', 'Medical, Nursing & Emergency Medicine', 'Medical & Healthcare'),
('dental_services', 'Dental Services', 'Medical & Healthcare'),
('logistics_supply', 'Logistics, Supply Chain & Procurement', 'Support'),
('legal_paralegal', 'Legal, Paralegal & Compliance', 'Professional'),
('intelligence_recon', 'Intelligence, Surveillance & Analysis', 'Operations'),
('search_rescue', 'Search & Rescue (SAR) & Disaster Response', 'Operations'),
('aviation_support', 'Naval Aviation Maintenance & Support', 'Aviation'),
('civil_military_ops', 'Public Affairs & Civil-Military Operations (CMO)', 'Administration'),
('training_instruct', 'Military Instruction & Physical Fitness Training', 'Training')
ON CONFLICT (id) DO NOTHING;

-- 4. Screening Criteria
INSERT INTO public.lookup_screening_criteria (id, title, category, description, is_mandatory, sort_order) VALUES
('crit_citizenship', 'Natural-born / Naturalized Filipino Citizen', 'eligibility', 'Must provide proof of Philippine citizenship (PSA Birth Cert or Valid PH Passport).', true, 1),
('crit_age', 'Age within 18 to 40 years old', 'eligibility', 'Verified from birth certificate or valid identification.', true, 2),
('crit_education', 'Baccalaureate Degree or Technical Diploma', 'eligibility', 'College graduate or completed 72 collegiate units / accredited technical course.', true, 3),
('crit_clearances', 'Good Moral Character & Clean Record', 'eligibility', 'NBI, Police, and Barangay Clearance without derogatory record.', true, 4),
('crit_health', 'Basic Physical & Mental Fitness', 'eligibility', 'Clear of disqualifying medical conditions for military reserve training.', true, 5),
('crit_availability', 'Commitment & Availability', 'general', 'Willingness to attend weekend drills, mobilization exercises, and training duties.', true, 6),
('crit_technical', 'Professional Skill Assessment', 'skills', 'Possesses special civilian qualifications beneficial to Naval Reserve Force readiness.', false, 7)
ON CONFLICT (id) DO NOTHING;

-- 5. Personnel / Reviewers
INSERT INTO public.lookup_personnel (id, name, rank_or_title, role, email, is_active) VALUES
('c0000000-0000-0000-0000-000000000001', 'CDR Ernesto Mendoza PN(GSC)', 'Recruitment Officer-in-Charge', 'Admin', 'oic.recruitment@navyreserve.mil.ph', true),
('c0000000-0000-0000-0000-000000000002', 'LCDR Maria Theresa Santos PN(Res)', 'Lead Screening Officer', 'Recruiter', 'screener.lead@navyreserve.mil.ph', true),
('c0000000-0000-0000-0000-000000000003', 'LTJG Rafael Del Rosario PN(Res)', 'Screening & Validation Specialist', 'Recruiter', 'evaluator.delrosario@navyreserve.mil.ph', true),
('c0000000-0000-0000-0000-000000000004', 'MCPO Virgilio Bautista PN', 'Senior Enlisted Advisor & Panel Member', 'Panel Member', 'panel.bautista@navyreserve.mil.ph', true),
('c0000000-0000-0000-0000-000000000005', 'CAPT Gabriel Navarro PN(MNSA)', 'Board President / Final Screening', 'Panel Member', 'board.navarro@navyreserve.mil.ph', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Recruitment Settings
INSERT INTO public.recruitment_settings (id, is_open, closes_at, announcement, updated_at)
VALUES (1, true, NULL, 'Philippine Navy Reserve Recruitment Cycle 2026 is officially OPEN. Join the Reserve Force and serve our maritime nation.', NOW())
ON CONFLICT (id) DO UPDATE SET
    is_open = EXCLUDED.is_open,
    announcement = EXCLUDED.announcement;
