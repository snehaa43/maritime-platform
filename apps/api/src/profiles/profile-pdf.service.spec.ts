import { ProfilePdfService } from './profile-pdf.service';

describe('ProfilePdfService', () => {
  const service = new ProfilePdfService();

  it('builds a valid PDF 1.4 summary buffer containing applicant details and empty applications notice', () => {
    const buffer = service.generateSummaryPdf({
      generatedAt: '2026-12-10T10:00:00.000Z',
      whoTheyAre: {
        fullName: 'Capt. Vikram Rao',
        isStudent: false,
        headline: 'Master Mariner experienced on LNG and Oil Tankers',
        nationality: 'Indian',
        dateOfBirth: '1988-05-14',
        location: 'Mumbai, Maharashtra, India',
        languages: ['English', 'Hindi'],
        contactEmail: 'seafarer.demo@example.com',
        contactPhone: '+919876543210',
      },
      whatTheyDo: {
        departmentName: 'Deck Department',
        rankName: 'Master / Captain',
        vesselTypes: ['LNG / LPG Gas Carrier'],
        availabilityDate: '2026-12-20',
        expectedSalaryPaise: 45000000,
        expectedSalaryCurrency: 'INR',
        expectedSalaryPeriod: 'MONTHLY',
        yearsOfExperience: 12,
        instituteName: null,
        courseName: null,
        expectedGraduationDate: null,
      },
      seaServices: [
        {
          id: 'ss_1',
          vesselName: 'MV Sagar LNG',
          vesselTypeName: 'LNG / LPG Gas Carrier',
          rankName: 'Master / Captain',
          companyName: 'Oceanic Shipping Ltd',
          fromDate: '2024-01-01',
          toDate: '2025-03-01',
        },
      ],
      whereTheyApplied: [],
    });

    const content = buffer.toString('utf8');
    expect(content.startsWith('%PDF-1.4\n')).toBe(true);
    expect(content.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(content).toContain('Capt. Vikram Rao');
    expect(content).toContain('INR 4,50,000');
    expect(content).toContain('MV Sagar LNG');
    expect(content).toContain('No job applications recorded yet.');
  });
});
