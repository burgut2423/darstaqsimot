import { Teacher, Subject, Requirement3271, TeacherRequirementScore } from '../types';

/**
 * Generates 50 realistic sample teachers for a given school, covering:
 * - 10 Primary teachers (boshlang'ich)
 * - 40 Upper grade teachers (yuqori) covering all curriculum subjects
 * - All PQ-3271 category tiers:
 *   1) Oliy toifali + yutuqli (100+ ball)
 *   2) Oliy toifali (70-80 ball)
 *   3) 1-toifali + yutuqli (60-70 ball)
 *   4) 1-toifali yutuqsiz (45-55 ball)
 *   5) 2-toifali (30-40 ball)
 *   6) Mutaxassis toifali (15-25 ball)
 *   7) O'rta maxsus (5-10 ball)
 * - Category Date (Malaka toifasi olingan sanasi) for tie-breaking
 */
export function generate50SampleTeachers(
  schoolId: string,
  subjects: Subject[],
  requirements: Requirement3271[]
): Teacher[] {
  const findSubjectIds = (codeKeywords: string[]): string[] => {
    return subjects
      .filter((s) => codeKeywords.some((k) => s.code.toLowerCase().includes(k.toLowerCase()) || s.name.toLowerCase().includes(k.toLowerCase())))
      .map((s) => s.id);
  };

  const getSubjIdByCode = (code: string): string => {
    const s = subjects.find((subj) => subj.code === code);
    return s ? s.id : (subjects[0]?.id || 'subj-1');
  };

  // Requirement helper
  const reqCategory = requirements.find((r) => r.code === '3271-T-01'); // Toifa (max 30)
  const reqCert = requirements.find((r) => r.code === '3271-T-02'); // Sertifikat (max 25)
  const reqOlimp = requirements.find((r) => r.code === '3271-T-03'); // Olimpiada (max 20)
  const reqPedagogy = requirements.find((r) => r.code === '3271-T-04'); // Metodik mahorat (max 15)
  const reqIT = requirements.find((r) => r.code === '3271-T-05'); // AKT / Raqamli (max 10)

  const buildScores = (toifaPts: number, certPts: number, olimpPts: number, pedPts: number, itPts: number): { scores: TeacherRequirementScore[]; total: number } => {
    const scores: TeacherRequirementScore[] = [];
    let total = 0;

    if (reqCategory) {
      scores.push({ requirementId: reqCategory.id, points: toifaPts, note: toifaPts >= 30 ? 'Oliy toifa' : toifaPts >= 20 ? '1-toifa' : toifaPts >= 10 ? '2-toifa' : 'Mutaxassis' });
      total += toifaPts;
    }
    if (reqCert) {
      scores.push({ requirementId: reqCert.id, points: certPts, note: certPts > 0 ? 'C1/IELTS Milliy sertifikat' : '' });
      total += certPts;
    }
    if (reqOlimp) {
      scores.push({ requirementId: reqOlimp.id, points: olimpPts, note: olimpPts > 0 ? 'Olimpiada va ilmiy tanlov g\'olibi' : '' });
      total += olimpPts;
    }
    if (reqPedagogy) {
      scores.push({ requirementId: reqPedagogy.id, points: pedPts, note: pedPts > 0 ? 'Xalqaro/Respublika master-klass va darsliklar' : '' });
      total += pedPts;
    }
    if (reqIT) {
      scores.push({ requirementId: reqIT.id, points: itPts, note: itPts > 0 ? 'Raqamli ta\'lim va AKT sertifikati' : '' });
      total += itPts;
    }

    return { scores, total };
  };

  const sampleSpecs: Array<{
    firstName: string;
    lastName: string;
    middleName: string;
    type: 'boshlangich' | 'yuqori';
    subjectCodes: string[];
    dualQualification?: boolean;
    dualSubjectCodes?: string[];
    canTakePrimaryClasses?: boolean;
    toifaPts: number;
    certPts: number;
    olimpPts: number;
    pedPts: number;
    itPts: number;
    categoryDate: string;
    phone: string;
  }> = [
    // --- 10 PRIMARY TEACHERS (Boshlang'ich sinf xodimlari) ---
    {
      firstName: 'Malika', lastName: 'Rahimova', middleName: 'Anvarovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2019-05-10', phone: '+998 90 123-45-01',
    },
    {
      firstName: 'Dilfuza', lastName: 'Xolmatova', middleName: 'Tohirovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 30, certPts: 15, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2020-03-15', phone: '+998 90 123-45-02',
    },
    {
      firstName: 'Shahnoza', lastName: 'Ismoilova', middleName: 'Bahromovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 20, certPts: 25, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2021-09-01', phone: '+998 90 123-45-03',
    },
    {
      firstName: 'Nigora', lastName: 'Sirojiddinova', middleName: 'Hasanovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 20, certPts: 0, olimpPts: 10, pedPts: 10, itPts: 10,
      categoryDate: '2022-01-20', phone: '+998 90 123-45-04',
    },
    {
      firstName: 'Gulnora', lastName: 'Qodirova', middleName: 'Rustamovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 10, certPts: 15, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2022-11-10', phone: '+998 90 123-45-05',
    },
    {
      firstName: 'Lola', lastName: 'Yusupova', middleName: 'Nodirovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 10, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 10,
      categoryDate: '2023-04-12', phone: '+998 90 123-45-06',
    },
    {
      firstName: 'Sevara', lastName: 'Nazarova', middleName: 'Otabekovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 0, certPts: 15, olimpPts: 0, pedPts: 5, itPts: 5,
      categoryDate: '2024-02-15', phone: '+998 90 123-45-07',
    },
    {
      firstName: 'Nargiza', lastName: 'Mirzayeva', middleName: 'Shavkatovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 0, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2024-09-01', phone: '+998 90 123-45-08',
    },
    {
      firstName: 'Munira', lastName: 'Akramova', middleName: 'Azizovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 0, certPts: 0, olimpPts: 0, pedPts: 5, itPts: 5,
      categoryDate: '2025-01-10', phone: '+998 90 123-45-09',
    },
    {
      firstName: 'Zulxumor', lastName: 'Hamroyeva', middleName: 'Jasurbekovna',
      type: 'boshlangich', subjectCodes: ['ONA', 'OQS', 'MAT', 'BOSH'],
      toifaPts: 0, certPts: 0, olimpPts: 0, pedPts: 0, itPts: 5,
      categoryDate: '2025-06-01', phone: '+998 90 123-45-10',
    },

    // --- 40 UPPER GRADE TEACHERS (Yuqori sinf xodimlari) ---
    // 1-4: Matematika / Algebra / Geometriya
    {
      firstName: 'Jamshid', lastName: 'Karimov', middleName: 'Olimovich',
      type: 'yuqori', subjectCodes: ['MAT', 'ALG', 'GEO'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2018-04-10', phone: '+998 91 234-56-11',
    },
    {
      firstName: 'Botir', lastName: 'Samatov', middleName: 'Erkinovich',
      type: 'yuqori', subjectCodes: ['MAT', 'ALG', 'GEO'],
      toifaPts: 30, certPts: 15, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2020-02-18', phone: '+998 91 234-56-12',
    },
    {
      firstName: 'Sardor', lastName: 'Murodov', middleName: 'Alisherovich',
      type: 'yuqori', subjectCodes: ['MAT', 'ALG', 'GEO'],
      toifaPts: 20, certPts: 15, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2021-05-12', phone: '+998 91 234-56-13',
    },
    {
      firstName: 'Farhod', lastName: 'Alimov', middleName: 'Tursunovich',
      type: 'yuqori', subjectCodes: ['MAT', 'ALG', 'GEO'],
      toifaPts: 10, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2023-01-15', phone: '+998 91 234-56-14',
    },

    // 5-8: Fizika / Astronomiya / Informatika
    {
      firstName: 'Anvar', lastName: 'Xalilov', middleName: 'Botirovich',
      type: 'yuqori', subjectCodes: ['FIZ', 'AST'], dualQualification: true, dualSubjectCodes: ['INF'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2017-09-01', phone: '+998 92 345-67-15',
    },
    {
      firstName: 'Sanjar', lastName: 'Botirov', middleName: 'Mansurovich',
      type: 'yuqori', subjectCodes: ['INF'], dualQualification: true, dualSubjectCodes: ['MAT'],
      toifaPts: 20, certPts: 25, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2021-03-20', phone: '+998 92 345-67-16',
    },
    {
      firstName: 'Rustam', lastName: 'Jo\'rayev', middleName: 'Akmalovich',
      type: 'yuqori', subjectCodes: ['FIZ'],
      toifaPts: 20, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2022-08-10', phone: '+998 92 345-67-17',
    },
    {
      firstName: 'Bobur', lastName: 'Shermatov', middleName: 'G\'ofurovich',
      type: 'yuqori', subjectCodes: ['INF'],
      toifaPts: 10, certPts: 15, olimpPts: 0, pedPts: 5, itPts: 10,
      categoryDate: '2023-06-01', phone: '+998 92 345-67-18',
    },

    // 9-12: Ona tili / Adabiyot
    {
      firstName: 'Guli', lastName: 'Sobirova', middleName: 'Ibrohimovna',
      type: 'yuqori', subjectCodes: ['ONA', 'ADB'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2019-01-10', phone: '+998 93 456-78-19',
    },
    {
      firstName: 'Madina', lastName: 'Raximova', middleName: 'Sirojiddinovna',
      type: 'yuqori', subjectCodes: ['ONA', 'ADB'],
      toifaPts: 30, certPts: 15, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2020-05-12', phone: '+998 93 456-78-20',
    },
    {
      firstName: 'Shohida', lastName: 'Hasanova', middleName: 'Muxtorovna',
      type: 'yuqori', subjectCodes: ['ONA', 'ADB'],
      toifaPts: 20, certPts: 15, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2021-10-05', phone: '+998 93 456-78-21',
    },
    {
      firstName: 'Gulbahor', lastName: 'Azimova', middleName: 'Nematovna',
      type: 'yuqori', subjectCodes: ['ONA', 'ADB'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2023-09-01', phone: '+998 93 456-78-22',
    },

    // 13-16: Chet tili (Ingliz tili) / Rus tili
    {
      firstName: 'Dildora', lastName: 'Usmonova', middleName: 'Farxodovna',
      type: 'yuqori', subjectCodes: ['ENG'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2018-11-20', phone: '+998 94 567-89-23',
    },
    {
      firstName: 'Nilufar', lastName: 'Yuldashova', middleName: 'Zokirovna',
      type: 'yuqori', subjectCodes: ['ENG'],
      toifaPts: 20, certPts: 25, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2020-07-15', phone: '+998 94 567-89-24',
    },
    {
      firstName: 'Elena', lastName: 'Ivanova', middleName: 'Sergeevna',
      type: 'yuqori', subjectCodes: ['RUS'],
      toifaPts: 30, certPts: 15, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2019-03-10', phone: '+998 94 567-89-25',
    },
    {
      firstName: 'Tatyana', lastName: 'Petrova', middleName: 'Viktorovna',
      type: 'yuqori', subjectCodes: ['RUS'],
      toifaPts: 20, certPts: 15, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2022-04-01', phone: '+998 94 567-89-26',
    },

    // 17-20: Kimyo / Biologiya
    {
      firstName: 'Otabek', lastName: 'Mahmudov', middleName: 'Shoxruxovich',
      type: 'yuqori', subjectCodes: ['KIM', 'BIO'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2019-02-14', phone: '+998 95 678-90-27',
    },
    {
      firstName: 'Zulayho', lastName: 'Narzullayeva', middleName: 'Qahramonovna',
      type: 'yuqori', subjectCodes: ['BIO'],
      toifaPts: 20, certPts: 15, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2021-01-20', phone: '+998 95 678-90-28',
    },
    {
      firstName: 'Jasur', lastName: 'Umirov', middleName: 'Tolipovich',
      type: 'yuqori', subjectCodes: ['KIM'],
      toifaPts: 20, certPts: 0, olimpPts: 15, pedPts: 5, itPts: 5,
      categoryDate: '2022-06-10', phone: '+998 95 678-90-29',
    },
    {
      firstName: 'Kamola', lastName: 'Ziyodova', middleName: 'Bahriddinovna',
      type: 'yuqori', subjectCodes: ['BIO'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2023-09-15', phone: '+998 95 678-90-30',
    },

    // 21-24: Tarix / Huquq / Tarbiya
    {
      firstName: 'Shavkat', lastName: 'Nurmatov', middleName: 'Abduqodirovich',
      type: 'yuqori', subjectCodes: ['THK', 'QDT', 'OZT', 'JHT', 'DHQ', 'TRB'],
      toifaPts: 30, certPts: 25, olimpPts: 20, pedPts: 15, itPts: 10,
      categoryDate: '2017-05-10', phone: '+998 97 789-01-31',
    },
    {
      firstName: 'Xurshid', lastName: 'G\'afforov', middleName: 'Ravshanovich',
      type: 'yuqori', subjectCodes: ['THK', 'QDT', 'OZT', 'JHT', 'DHQ'],
      toifaPts: 20, certPts: 15, olimpPts: 10, pedPts: 10, itPts: 5,
      categoryDate: '2020-11-01', phone: '+998 97 789-01-32',
    },
    {
      firstName: 'Ma\'mura', lastName: 'Tursunova', middleName: 'Ilhomovna',
      type: 'yuqori', subjectCodes: ['TRB', 'DHQ'],
      toifaPts: 20, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2021-08-20', phone: '+998 97 789-01-33',
    },
    {
      firstName: 'Bahrom', lastName: 'Latipov', middleName: 'Salimovich',
      type: 'yuqori', subjectCodes: ['OZT', 'JHT'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2023-03-01', phone: '+998 97 789-01-34',
    },

    // 25-28: Geografiya / Iqtisodiyot
    {
      firstName: 'Murod', lastName: 'Eshonov', middleName: 'Odilovich',
      type: 'yuqori', subjectCodes: ['GEG', 'IQT'],
      toifaPts: 30, certPts: 15, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2018-10-10', phone: '+998 98 890-12-35',
    },
    {
      firstName: 'Surayyo', lastName: 'Davronova', middleName: 'Omonovna',
      type: 'yuqori', subjectCodes: ['GEG'],
      toifaPts: 20, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2021-04-15', phone: '+998 98 890-12-36',
    },
    {
      firstName: 'Lochin', lastName: 'Qurbonov', middleName: 'Xalilovich',
      type: 'yuqori', subjectCodes: ['GEG', 'IQT'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2022-10-01', phone: '+998 98 890-12-37',
    },
    {
      firstName: 'Nargis', lastName: 'Tojiyeva', middleName: 'Shomurodovna',
      type: 'yuqori', subjectCodes: ['GEG'],
      toifaPts: 0, certPts: 15, olimpPts: 0, pedPts: 5, itPts: 5,
      categoryDate: '2024-01-10', phone: '+998 98 890-12-38',
    },

    // 29-32: Texnologiya / Tasviriy san'at / Chizmachilik
    {
      firstName: 'Qodir', lastName: 'Toshmatov', middleName: 'Meliyevich',
      type: 'yuqori', subjectCodes: ['TEX', 'CHIZ', 'TAS'],
      toifaPts: 30, certPts: 15, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2019-06-01', phone: '+998 99 901-23-39',
    },
    {
      firstName: 'Nodira', lastName: 'Mamatqulova', middleName: 'Tojiyevna',
      type: 'yuqori', subjectCodes: ['TEX', 'TAS'],
      toifaPts: 20, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2021-02-10', phone: '+998 99 901-23-40',
    },
    {
      firstName: 'Mansur', lastName: 'Soliyev', middleName: 'Izzatovich',
      type: 'yuqori', subjectCodes: ['TEX', 'CHIZ'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2023-05-15', phone: '+998 99 901-23-41',
    },
    {
      firstName: 'Feruza', lastName: 'Jumayeva', middleName: 'Ochilovna',
      type: 'yuqori', subjectCodes: ['TAS'],
      toifaPts: 0, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2024-08-01', phone: '+998 99 901-23-42',
    },

    // 33-36: Musiqa / Jismoniy tarbiya
    {
      firstName: 'Alisher', lastName: 'Mirzayev', middleName: 'Boqiyevich',
      type: 'yuqori', subjectCodes: ['MUS'],
      toifaPts: 30, certPts: 15, olimpPts: 15, pedPts: 10, itPts: 10,
      categoryDate: '2018-03-20', phone: '+998 90 321-43-43',
    },
    {
      firstName: 'Sharof', lastName: 'Mavlonov', middleName: 'Esonovich',
      type: 'yuqori', subjectCodes: ['JIS'],
      toifaPts: 30, certPts: 0, olimpPts: 20, pedPts: 10, itPts: 10,
      categoryDate: '2019-09-01', phone: '+998 90 321-43-44',
    },
    {
      firstName: 'Erkin', lastName: 'Xolboyev', middleName: 'G\'ayratovich',
      type: 'yuqori', subjectCodes: ['JIS'],
      toifaPts: 20, certPts: 0, olimpPts: 15, pedPts: 5, itPts: 5,
      categoryDate: '2021-07-10', phone: '+998 90 321-43-45',
    },
    {
      firstName: 'Shoira', lastName: 'Haitova', middleName: 'Norbekovna',
      type: 'yuqori', subjectCodes: ['MUS'],
      toifaPts: 10, certPts: 0, olimpPts: 5, pedPts: 5, itPts: 5,
      categoryDate: '2023-02-15', phone: '+998 90 321-43-46',
    },

    // 37-40: Qo'shimcha dual va mutaxassis o'qituvchilar (Full subject backup coverage)
    {
      firstName: 'Sherzod', lastName: 'Eshmurodov', middleName: 'Qudratovich',
      type: 'yuqori', subjectCodes: ['MAT', 'ALG', 'GEO'], dualQualification: true, dualSubjectCodes: ['INF'],
      toifaPts: 20, certPts: 15, olimpPts: 10, pedPts: 5, itPts: 10,
      categoryDate: '2022-03-10', phone: '+998 91 432-54-47',
    },
    {
      firstName: 'Lutfiya', lastName: 'Xusanova', middleName: 'Xolmurodovna',
      type: 'yuqori', subjectCodes: ['ENG'], dualQualification: true, dualSubjectCodes: ['RUS'],
      toifaPts: 20, certPts: 25, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2022-09-15', phone: '+998 91 432-54-48',
    },
    {
      firstName: 'Zarif', lastName: 'Siddiqov', middleName: 'Hakimovich',
      type: 'yuqori', subjectCodes: ['FIZ', 'KIM'],
      toifaPts: 10, certPts: 0, olimpPts: 10, pedPts: 5, itPts: 5,
      categoryDate: '2023-11-20', phone: '+998 91 432-54-49',
    },
    {
      firstName: 'Asal', lastName: 'Yodgorova', middleName: 'Ilyosovna',
      type: 'yuqori', subjectCodes: ['BIO', 'GEG'],
      toifaPts: 0, certPts: 15, olimpPts: 0, pedPts: 5, itPts: 5,
      categoryDate: '2024-05-01', phone: '+998 91 432-54-50',
    },
  ];

  return sampleSpecs.map((spec, idx) => {
    const subjectIds = spec.subjectCodes.map((code) => getSubjIdByCode(code));
    const dualSubjIds = spec.dualSubjectCodes ? spec.dualSubjectCodes.map((code) => getSubjIdByCode(code)) : [];
    const { scores, total } = buildScores(spec.toifaPts, spec.certPts, spec.olimpPts, spec.pedPts, spec.itPts);

    const ustama823Score = Math.min(100, Math.max(40, Math.round(total * 0.92 + (idx % 7) * 2)));

    return {
      id: `sample-tch-${schoolId}-${idx + 1}`,
      schoolId,
      firstName: spec.firstName,
      lastName: spec.lastName,
      middleName: spec.middleName,
      type: spec.type,
      subjectIds,
      dualQualification: spec.dualQualification || false,
      dualQualificationSubjectIds: dualSubjIds,
      canTakePrimaryClasses: spec.canTakePrimaryClasses || false,
      scores,
      totalScore: total,
      ustama823Score,
      maxHoursStandard: spec.type === 'boshlangich' ? 18 : 20,
      allowOverloadUpTo30: false,
      categoryDate: spec.categoryDate,
      phone: spec.phone,
      status: 'faol',
    };
  });
}
