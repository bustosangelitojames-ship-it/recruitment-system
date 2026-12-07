import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const CSV_PATH =
  '/Users/angelitojamesbustos/Downloads/RSAST - BCMC 2027 ENLISTMENT APPLICATION FORM.xlsx - Form Responses 1.csv';
const SOURCE_FILE = path.basename(CSV_PATH);

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && process.env[match[1].trim()] === undefined) {
      process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));
loadEnvFile(path.resolve(process.cwd(), '.env'));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('placeholder') || serviceRoleKey.includes('placeholder')) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
}
if (!fs.existsSync(CSV_PATH)) throw new Error(`CSV not found: ${CSV_PATH}`);

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  if (!rows.length) return { headers: [], records: [] };

  const headers = rows[0].map((header, index) => {
    const trimmed = header.replace(/^\uFEFF/, '').trim();
    const count = rows[0].slice(0, index).filter((item) => item.trim() === header.trim()).length;
    return count > 0 ? `${trimmed || `Column ${index + 1}`} (${count + 1})` : trimmed || `Column ${index + 1}`;
  });

  const records = rows.slice(1).filter((values) => values.some((value) => value.trim())).map((values) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = (values[index] || '').trim();
    });
    return record;
  });
  return { headers, records };
}

const value = (record, name) => {
  if (record[name] !== undefined) return record[name];
  const trimmedName = name.trim();
  if (record[trimmedName] !== undefined) return record[trimmedName];
  const matchingKey = Object.keys(record).find((key) => key.trim() === trimmedName);
  return matchingKey ? record[matchingKey] : '';
};
const clean = (input) => {
  const text = (input || '').trim();
  return text && !/^n\/?a$/i.test(text) && !/^none$/i.test(text) ? text : '';
};
const nameParts = (record) => {
  const first = clean(value(record, 'First Name'));
  const middle = clean(value(record, 'Middle Name'));
  const last = clean(value(record, 'Last Name'));
  const extension = clean(value(record, 'Extension'));
  return {
    first,
    middle,
    last,
    extension,
    fullName: [first, middle, last, extension].filter(Boolean).join(' ') || 'Imported Applicant',
  };
};
const yesNo = (input) => /^yes$/i.test((input || '').trim());
const yesNoOrUnknown = (input) => {
  const text = (input || '').trim();
  if (/^yes$/i.test(text)) return true;
  if (/^no$/i.test(text)) return false;
  return null;
};
const integer = (input) => {
  const number = Number.parseInt((input || '').replace(/[^\d]/g, ''), 10);
  return Number.isFinite(number) ? number : null;
};
const decimal = (input) => {
  const number = Number.parseFloat((input || '').replace(/[^\d.]/g, ''));
  return Number.isFinite(number) ? number : null;
};
const isoDate = (input) => {
  const text = (input || '').trim();
  if (!text) return null;
  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const [, month, day, year] = slash;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  const dash = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (dash) return `${dash[1]}-${dash[2].padStart(2, '0')}-${dash[3].padStart(2, '0')}`;
  return null;
};
const isoTimestamp = (input) => {
  const match = (input || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
  if (!match) return new Date().toISOString();
  const [, month, day, year, hour, minute, second = '0'] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const csvText = fs.readFileSync(CSV_PATH, 'utf8');
const { records } = parseCsv(csvText);

let inserted = 0;
let updated = 0;
let failed = 0;

for (let index = 0; index < records.length; index++) {
  const record = records[index];
  const sourceRow = index + 2;
  const names = nameParts(record);
  const email = clean(value(record, 'Primary Email Address')).toLowerCase();
  const secondaryEmail = clean(value(record, 'Secondary Email Address'));
  const phone = clean(value(record, 'Primary Cellphone #')) || clean(value(record, 'Telephone Number'));
  const provinceCity = clean(value(record, 'Present Address')) || 'Philippines';
  const skills = clean(value(record, 'Skills'))
    .split(/[,;/]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const existing = await supabase
    .from('applicants')
    .select('id')
    .eq('csv_source_file', SOURCE_FILE)
    .eq('csv_source_row', sourceRow)
    .maybeSingle();
  if (existing.error) {
    console.error(`Row ${sourceRow}: lookup failed: ${existing.error.message}`);
    failed++;
    continue;
  }

  let applicantNumber = null;
  if (!existing.data) {
    const generated = await supabase.rpc('generate_applicant_number');
    if (generated.error || !generated.data) {
      console.error(`Row ${sourceRow}: applicant number failed: ${generated.error?.message || 'No number returned'}`);
      failed++;
      continue;
    }
    applicantNumber = String(generated.data).replace(/^NRR-\d{4}-/, 'OAN-2027-');
  }

  const submittedAt = isoTimestamp(value(record, 'Timestamp'));
  const profile = {
    first_name: names.first || null,
    middle_name: names.middle || null,
    last_name: names.last || null,
    name_extension: names.extension || null,
    nickname_aliases: clean(value(record, 'Nickname/Aliases')) || null,
    present_address: clean(value(record, 'Present Address')) || null,
    permanent_address: clean(value(record, 'Permanent Address')) || null,
    birthday: isoDate(value(record, 'Birthday ')),
    birth_place: clean(value(record, 'Birth Place (City, Province)')) || null,
    telephone_number: clean(value(record, 'Telephone Number')) || null,
    contact_number: phone || `00000000000`,
    secondary_contact_number: clean(value(record, 'Secondary Cellphone #')) || null,
    sex: clean(value(record, 'Sex')) || null,
    civil_status: clean(value(record, 'Civil Status')) || null,
    height_cm: decimal(value(record, 'Height (cm)')),
    weight_kg: decimal(value(record, 'Weight (kg)')),
    build: clean(value(record, 'Build (light/medium/heavy)')) || null,
    religion: clean(value(record, 'Religion')) || null,
    ethnic_group: clean(value(record, 'Ethnic Group')) || null,
    blood_type: clean(value(record, 'Blood Type')) || null,
    complexion: clean(value(record, 'Complexion')) || null,
    email: email || `missing-email-${sourceRow}@import.local`,
    secondary_email: secondaryEmail || null,
    distinguishing_marks: clean(value(record, 'Visible Distinguishing Marks')) || null,
    languages_spoken: clean(value(record, 'Language/Dialect Spoken')) || null,
    citizenship: clean(value(record, 'Citizenship')) || null,
    father_name: clean(value(record, "Father's Complete Name")) || null,
    father_birth_place: clean(value(record, "Father's Birth Place")) || null,
    mother_name: clean(value(record, "Mother's Complete Name")) || null,
    mother_birth_place: clean(value(record, "Mother's Birth Place")) || null,
    sibling_count: integer(value(record, 'How many siblings do you have')),
    hobbies: clean(value(record, 'What is a hobby or project outside of work/school that you are passionate about, and what have you learned from it?')) || null,
    volunteer_membership: clean(value(record, 'Are you a member of any volunteer groups? Specify.')) || null,
    educational_attainment: clean(value(record, 'Highest Educational Attainment')) || null,
    course: clean(value(record, 'Course')) || null,
    school_name: clean(value(record, 'School Name')) || null,
    school_address: clean(value(record, 'School Address')) || null,
    education_completed: yesNoOrUnknown(value(record, 'Completed')),
    facebook_account: clean(value(record, 'Personal Facebook Account')) || null,
    other_facebook_account: clean(value(record, 'Other Facebook Account')) || null,
    messenger_account: clean(value(record, 'Messenger Account')) || null,
    viber_number: clean(value(record, 'Viber Number')) || null,
    telegram_number: clean(value(record, 'Telegram Number')) || null,
    whatsapp_number: clean(value(record, 'Whatsapp Number')) || null,
    tiktok_account: clean(value(record, 'Tiktok Account')) || null,
    youtube_account: clean(value(record, 'Youtube Account')) || null,
    company_name: clean(value(record, 'Company')) || null,
    employment_address: clean(value(record, 'Address')) || null,
    employment_start_date: clean(value(record, 'Start Date')) || null,
    employment_end_date: clean(value(record, 'End Date')) || null,
    education_course: clean(value(record, 'Course 2')) || null,
    education_start_date: clean(value(record, 'Date Started')) || null,
    education_end_date: clean(value(record, 'End')) || null,
    education_completed_other: yesNoOrUnknown(value(record, 'Complete')),
    program_discovery: clean(value(record, 'How did you find out about the Philippine Navy Enlistment program with 122nd Naval Combat Support Squadron Reserve?')) || null,
    reservist_motivation: clean(value(record, 'Why do you want to become a Philippine Navy reservist?')) || null,
    reservist_awareness: clean(value(record, 'Are you aware that serving as reservist is a voluntary service and does not provide a regular monthly salary or standard employment benefits?')) || null,
    reservist_balance_plan: clean(value(record, 'How do you plan to balance your civilian career or studies with your voluntary obligations as a Navy Reservist?')) || null,
    photo_url: clean(value(record, 'Upload recent 2x2 photo')) || null,
    wave_number: clean(value(record, 'WAVE #')) || null,
  };

  const applicantPayload = {
    full_name: names.fullName,
    contact_number: profile.contact_number,
    email: profile.email,
    province_city: provinceCity,
    current_profession: clean(value(record, 'Current Occupation')) || 'Not specified',
    skills_specialization: skills,
    relevant_experience: profile.reservist_motivation || profile.hobbies || 'Imported from BCMC 2027 CSV',
    availability: 'Flexible',
    eligibility_status: 'Pending Verification',
    current_recruitment_status: 'New Application',
    next_action: 'Initial Document & Eligibility Screening',
    date_applied: submittedAt,
    last_updated: submittedAt,
    remarks: 'Imported from RSAST BCMC 2027 enlistment form CSV',
    is_active: true,
    csv_source_file: SOURCE_FILE,
    csv_source_row: sourceRow,
    csv_profile: record,
    ...Object.fromEntries(Object.entries(profile).filter(([key]) => key !== 'contact_number' && key !== 'email')),
  };

  let applicantId = existing.data?.id;
  if (applicantId) {
    const updatedResult = await supabase
      .from('applicants')
      .update(applicantPayload)
      .eq('id', applicantId)
      .select('id')
      .single();
    if (updatedResult.error) {
      console.error(`Row ${sourceRow}: applicant update failed: ${updatedResult.error.message}`);
      failed++;
      continue;
    }
  } else {
    const insertedResult = await supabase
      .from('applicants')
      .insert({ ...applicantPayload, applicant_number: applicantNumber })
      .select('id')
      .single();
    if (insertedResult.error || !insertedResult.data) {
      console.error(`Row ${sourceRow}: applicant insert failed: ${insertedResult.error?.message || 'No record returned'}`);
      failed++;
      continue;
    }
    applicantId = insertedResult.data.id;
  }

  const applicationLookup = await supabase
    .from('applications')
    .select('id')
    .eq('applicant_id', applicantId)
    .maybeSingle();

  if (applicationLookup.error) {
    console.error(`Row ${sourceRow}: application lookup failed: ${applicationLookup.error.message}`);
    failed++;
  } else if (applicationLookup.data) {
    const result = await supabase
      .from('applications')
      .update({
        submitted_at: submittedAt,
        raw_data: record,
        consent_given: true,
        consent_text_version: 'RA-10173-v1',
        ip_hash: 'csv-bcmc-import',
      })
      .eq('id', applicationLookup.data.id);
    if (result.error) {
      console.error(`Row ${sourceRow}: application update failed: ${result.error.message}`);
      failed++;
    } else {
      updated++;
    }
  } else {
    const result = await supabase.from('applications').insert({
      applicant_id: applicantId,
      submitted_at: submittedAt,
      raw_data: record,
      consent_given: true,
      consent_text_version: 'RA-10173-v1',
      ip_hash: 'csv-bcmc-import',
    });
    if (result.error) {
      console.error(`Row ${sourceRow}: application insert failed: ${result.error.message}`);
      failed++;
    } else {
      inserted++;
    }
  }
}

console.log(`BCMC CSV seeding complete: ${records.length} rows read, ${inserted} inserted, ${updated} updated, ${failed} failed.`);
