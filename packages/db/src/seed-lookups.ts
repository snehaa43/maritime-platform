import { type PrismaClient } from './generated/prisma/client';

export interface DepartmentSeedItem {
  code: string;
  name: string;
  sortOrder: number;
}

export interface RankSeedItem {
  code: string;
  name: string;
  departmentCode: string;
  isCadetOrStudent: boolean;
  sortOrder: number;
}

export interface VesselTypeSeedItem {
  code: string;
  name: string;
  category: string;
  sortOrder: number;
}

export const DEPARTMENT_SEED_DATA: readonly DepartmentSeedItem[] = [
  { code: 'DECK', name: 'Deck Department', sortOrder: 10 },
  { code: 'ENGINE', name: 'Engine Department', sortOrder: 20 },
  { code: 'GALLEY', name: 'Galley & Catering', sortOrder: 30 },
  { code: 'OFFSHORE', name: 'Offshore & Marine Ops', sortOrder: 40 },
  { code: 'CADET_STUDENT', name: 'Cadet / Maritime Academy', sortOrder: 50 },
] as const;

export const RANK_SEED_DATA: readonly RankSeedItem[] = [
  {
    code: 'MASTER',
    name: 'Master / Captain',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 10,
  },
  {
    code: 'CHIEF_OFFICER',
    name: 'Chief Officer',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 20,
  },
  {
    code: 'SECOND_OFFICER',
    name: 'Second Officer',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 30,
  },
  {
    code: 'THIRD_OFFICER',
    name: 'Third Officer',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 40,
  },
  { code: 'BOSUN', name: 'Bosun', departmentCode: 'DECK', isCadetOrStudent: false, sortOrder: 50 },
  {
    code: 'AB_SEAMAN',
    name: 'Able Seaman (AB)',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 60,
  },
  {
    code: 'OS_SEAMAN',
    name: 'Ordinary Seaman (OS)',
    departmentCode: 'DECK',
    isCadetOrStudent: false,
    sortOrder: 70,
  },

  {
    code: 'CHIEF_ENGINEER',
    name: 'Chief Engineer',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 110,
  },
  {
    code: 'SECOND_ENGINEER',
    name: 'Second Engineer',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 120,
  },
  {
    code: 'THIRD_ENGINEER',
    name: 'Third Engineer',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 130,
  },
  {
    code: 'FOURTH_ENGINEER',
    name: 'Fourth Engineer',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 140,
  },
  {
    code: 'ETO',
    name: 'Electro-Technical Officer (ETO)',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 150,
  },
  {
    code: 'MOTORMAN',
    name: 'Motorman / Oiler',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 160,
  },
  {
    code: 'WIPER',
    name: 'Wiper / Engine Rating',
    departmentCode: 'ENGINE',
    isCadetOrStudent: false,
    sortOrder: 170,
  },

  {
    code: 'CHIEF_COOK',
    name: 'Chief Cook',
    departmentCode: 'GALLEY',
    isCadetOrStudent: false,
    sortOrder: 210,
  },
  {
    code: 'MESSMAN',
    name: 'Steward / Messman',
    departmentCode: 'GALLEY',
    isCadetOrStudent: false,
    sortOrder: 220,
  },

  {
    code: 'OIM',
    name: 'Offshore Installation Manager (OIM)',
    departmentCode: 'OFFSHORE',
    isCadetOrStudent: false,
    sortOrder: 310,
  },
  {
    code: 'DPO',
    name: 'Dynamic Positioning Operator (DPO)',
    departmentCode: 'OFFSHORE',
    isCadetOrStudent: false,
    sortOrder: 320,
  },
  {
    code: 'CRANE_OPERATOR',
    name: 'Offshore Crane Operator',
    departmentCode: 'OFFSHORE',
    isCadetOrStudent: false,
    sortOrder: 330,
  },

  {
    code: 'DECK_CADET',
    name: 'Deck Cadet',
    departmentCode: 'CADET_STUDENT',
    isCadetOrStudent: true,
    sortOrder: 410,
  },
  {
    code: 'ENGINE_CADET',
    name: 'Engine Cadet / TME',
    departmentCode: 'CADET_STUDENT',
    isCadetOrStudent: true,
    sortOrder: 420,
  },
  {
    code: 'ETO_CADET',
    name: 'ETO Trainee / Cadet',
    departmentCode: 'CADET_STUDENT',
    isCadetOrStudent: true,
    sortOrder: 430,
  },
  {
    code: 'GP_TRAINEE',
    name: 'GP Rating Trainee / Student',
    departmentCode: 'CADET_STUDENT',
    isCadetOrStudent: true,
    sortOrder: 440,
  },
] as const;

export const VESSEL_TYPE_SEED_DATA: readonly VesselTypeSeedItem[] = [
  {
    code: 'CRUDE_OIL_TANKER',
    name: 'Crude Oil Tanker (VLCC / Suezmax / Aframax)',
    category: 'Tanker',
    sortOrder: 10,
  },
  {
    code: 'PRODUCT_CHEMICAL_TANKER',
    name: 'Product / Chemical Tanker',
    category: 'Tanker',
    sortOrder: 20,
  },
  { code: 'LNG_LPG_CARRIER', name: 'LNG / LPG Gas Carrier', category: 'Gas', sortOrder: 30 },
  {
    code: 'BULK_CARRIER',
    name: 'Bulk Carrier (Capesize / Panamax / Supramax)',
    category: 'Dry Cargo',
    sortOrder: 40,
  },
  { code: 'CONTAINER_SHIP', name: 'Container Vessel', category: 'Container', sortOrder: 50 },
  {
    code: 'GENERAL_CARGO',
    name: 'General Cargo / Multipurpose',
    category: 'Dry Cargo',
    sortOrder: 60,
  },
  {
    code: 'RORO_CAR_CARRIER',
    name: 'Ro-Ro / Car Carrier (PCTC)',
    category: 'Ro-Ro',
    sortOrder: 70,
  },
  {
    code: 'OFFSHORE_AHTS_PSV',
    name: 'Offshore Support (AHTS / PSV / DSV)',
    category: 'Offshore',
    sortOrder: 80,
  },
  { code: 'FPSO_RIG', name: 'FPSO / Offshore Drilling Rig', category: 'Offshore', sortOrder: 90 },
  {
    code: 'PASSENGER_CRUISE',
    name: 'Passenger / Cruise / Ferry',
    category: 'Passenger',
    sortOrder: 100,
  },
  {
    code: 'TUG_HARBOUR',
    name: 'Tug / Harbour Craft / Dredger',
    category: 'Coastal',
    sortOrder: 110,
  },
] as const;

export async function seedLookups(prisma: PrismaClient): Promise<void> {
  const departmentMap = new Map<string, string>();

  for (const dept of DEPARTMENT_SEED_DATA) {
    const saved = await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name, sortOrder: dept.sortOrder, isActive: true },
      create: { code: dept.code, name: dept.name, sortOrder: dept.sortOrder, isActive: true },
    });
    departmentMap.set(dept.code, saved.id);
  }

  for (const rank of RANK_SEED_DATA) {
    const departmentId = departmentMap.get(rank.departmentCode);
    if (!departmentId) {
      throw new Error(`Missing seeded department for code: ${rank.departmentCode}`);
    }
    await prisma.rank.upsert({
      where: { code: rank.code },
      update: {
        name: rank.name,
        departmentId,
        isCadetOrStudent: rank.isCadetOrStudent,
        sortOrder: rank.sortOrder,
        isActive: true,
      },
      create: {
        code: rank.code,
        name: rank.name,
        departmentId,
        isCadetOrStudent: rank.isCadetOrStudent,
        sortOrder: rank.sortOrder,
        isActive: true,
      },
    });
  }

  for (const vesselType of VESSEL_TYPE_SEED_DATA) {
    await prisma.vesselType.upsert({
      where: { code: vesselType.code },
      update: {
        name: vesselType.name,
        category: vesselType.category,
        sortOrder: vesselType.sortOrder,
        isActive: true,
      },
      create: {
        code: vesselType.code,
        name: vesselType.name,
        category: vesselType.category,
        sortOrder: vesselType.sortOrder,
        isActive: true,
      },
    });
  }
}
