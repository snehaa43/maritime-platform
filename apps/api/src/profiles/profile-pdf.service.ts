import { Injectable } from '@nestjs/common';
import { formatInrFromPaise } from '@maritime/validation';

export interface ProfileSummaryView {
  generatedAt: string;
  whoTheyAre: {
    fullName: string;
    isStudent: boolean;
    headline: string | null;
    nationality: string;
    dateOfBirth: string | null;
    location: string | null;
    languages: string[];
    contactEmail: string | null;
    contactPhone: string | null;
  };
  whatTheyDo: {
    departmentName: string | null;
    rankName: string | null;
    vesselTypes: string[];
    availabilityDate: string | null;
    expectedSalaryPaise: number | null;
    expectedSalaryCurrency: string;
    expectedSalaryPeriod: string;
    yearsOfExperience: number | null;
    instituteName: string | null;
    courseName: string | null;
    expectedGraduationDate: string | null;
  };
  seaServices: Array<{
    id: string;
    vesselName: string;
    vesselTypeName: string;
    rankName: string;
    companyName: string;
    fromDate: string;
    toDate: string | null;
  }>;
  whereTheyApplied: Array<{
    applicationId: string;
    jobTitle: string;
    companyName: string;
    status: string;
    appliedAt: string;
  }>;
}

interface PdfLine {
  text: string;
  bold: boolean;
  fontSize: number;
  leading: number;
}

function escapePdfText(raw: string): string {
  // Strip non-ASCII outside WinAnsi printable range cleanly while preserving punctuation
  const ascii = raw.replace(/[^\x20-\x7e]/g, ' ');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (current.length === 0) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current.length > 0) {
    lines.push(current);
  }
  return lines;
}

/**
 * Pure TypeScript PDF 1.4 summary generator for applicant profiles (no native binary deps).
 */
@Injectable()
export class ProfilePdfService {
  generateSummaryPdf(summary: ProfileSummaryView): Buffer {
    const lines: PdfLine[] = [];

    const pushLine = (
      text: string,
      options?: { bold?: boolean; fontSize?: number; leading?: number },
    ) => {
      const bold = options?.bold ?? false;
      const fontSize = options?.fontSize ?? 10;
      const leading = options?.leading ?? 15;
      const maxChars = fontSize >= 14 ? 62 : 84;
      for (const wrapped of wrapText(text, maxChars)) {
        lines.push({ text: wrapped, bold, fontSize, leading });
      }
    };

    const pushSpacer = (leading = 10) => {
      lines.push({ text: '', bold: false, fontSize: 10, leading });
    };

    const { whoTheyAre, whatTheyDo, seaServices, whereTheyApplied } = summary;

    pushLine('MARITIME RECRUITMENT PLATFORM - APPLICANT PROFILE SUMMARY', {
      bold: true,
      fontSize: 12,
      leading: 18,
    });
    pushLine(
      `${whoTheyAre.fullName} (${whoTheyAre.isStudent ? 'Cadet / Student Profile' : 'Seafarer Profile'})`,
      { bold: true, fontSize: 16, leading: 22 },
    );
    if (whoTheyAre.headline) {
      pushLine(whoTheyAre.headline, { fontSize: 10, leading: 15 });
    }
    pushSpacer(10);

    pushLine('WHO THEY ARE & CONTACT DETAILS', { bold: true, fontSize: 11, leading: 16 });
    pushLine(`Nationality: ${whoTheyAre.nationality}`);
    if (whoTheyAre.dateOfBirth) pushLine(`Date of Birth: ${whoTheyAre.dateOfBirth}`);
    if (whoTheyAre.location) pushLine(`Location: ${whoTheyAre.location}`);
    pushLine(`Languages: ${whoTheyAre.languages.join(', ')}`);
    pushLine(`Contact Email: ${whoTheyAre.contactEmail ?? 'Not provided'}`);
    pushLine(`Contact Phone: ${whoTheyAre.contactPhone ?? 'Not provided'}`);
    pushSpacer(10);

    pushLine('WHAT THEY DO', { bold: true, fontSize: 11, leading: 16 });
    if (whoTheyAre.isStudent) {
      pushLine(`Institute: ${whatTheyDo.instituteName ?? 'Not provided'}`);
      pushLine(`Course: ${whatTheyDo.courseName ?? 'Not provided'}`);
      pushLine(`Expected Graduation: ${whatTheyDo.expectedGraduationDate ?? 'Not provided'}`);
    } else {
      pushLine(`Department: ${whatTheyDo.departmentName ?? 'Not specified'}`);
      pushLine(`Rank: ${whatTheyDo.rankName ?? 'Not specified'}`);
      pushLine(
        `Vessel Types: ${whatTheyDo.vesselTypes.length > 0 ? whatTheyDo.vesselTypes.join(', ') : 'Not specified'}`,
      );
      if (whatTheyDo.yearsOfExperience !== null) {
        pushLine(`Years of Experience: ${whatTheyDo.yearsOfExperience}`);
      }
      if (whatTheyDo.availabilityDate) {
        pushLine(`Available From: ${whatTheyDo.availabilityDate}`);
      }
      if (whatTheyDo.expectedSalaryPaise !== null) {
        pushLine(
          `Expected Salary: ${formatInrFromPaise(whatTheyDo.expectedSalaryPaise)} / ${whatTheyDo.expectedSalaryPeriod.toLowerCase()}`,
        );
      }
    }
    pushSpacer(10);

    pushLine(`SEA SERVICE HISTORY (${seaServices.length})`, {
      bold: true,
      fontSize: 11,
      leading: 16,
    });
    if (seaServices.length === 0) {
      pushLine('No sea service entries recorded.');
    } else {
      for (const entry of seaServices) {
        const period = `${entry.fromDate} to ${entry.toDate ?? 'Present'}`;
        pushLine(
          `- ${entry.vesselName} | ${entry.rankName} | ${entry.vesselTypeName} | ${entry.companyName} (${period})`,
        );
      }
    }
    pushSpacer(10);

    pushLine(`WHERE THEY APPLIED (${whereTheyApplied.length})`, {
      bold: true,
      fontSize: 11,
      leading: 16,
    });
    if (whereTheyApplied.length === 0) {
      pushLine('No job applications recorded yet.');
    } else {
      for (const app of whereTheyApplied) {
        pushLine(`- ${app.jobTitle} at ${app.companyName} [${app.status}] (${app.appliedAt})`);
      }
    }

    pushSpacer(12);
    pushLine(`Generated on ${summary.generatedAt.slice(0, 10)}`, { fontSize: 9, leading: 12 });

    // Paginate onto A4/Letter (612x792 pt, top y=750, bottom y=50)
    const pages: string[] = [];
    let ops: string[] = [];
    let y = 750;

    for (const line of lines) {
      if (y - line.leading < 50) {
        pages.push(ops.join('\n'));
        ops = [];
        y = 750;
      }
      if (line.text.length > 0) {
        const fontRef = line.bold ? '/F2' : '/F1';
        ops.push(
          `BT ${fontRef} ${line.fontSize} Tf 50 ${y} Td (${escapePdfText(line.text)}) Tj ET`,
        );
      }
      y -= line.leading;
    }
    if (ops.length > 0 || pages.length === 0) {
      pages.push(ops.join('\n'));
    }

    return this.assemblePdf(pages);
  }

  private assemblePdf(pageStreams: string[]): Buffer {
    // Object 1: Catalog, Object 2: Pages, Object 3: F1 Helvetica, Object 4: F2 Helvetica-Bold
    // Page i uses objects: 5 + i*2 (Page), 6 + i*2 (Content stream)
    const objects: string[] = [];
    const pageObjNums = pageStreams.map((_, idx) => 5 + idx * 2);

    objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    objects.push(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`,
    );
    objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
    objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

    pageStreams.forEach((stream, idx) => {
      const pageNum = 5 + idx * 2;
      const contentNum = pageNum + 1;
      const streamBytes = Buffer.byteLength(stream, 'utf8');

      objects.push(
        `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`,
      );
      objects.push(
        `${contentNum} 0 obj\n<< /Length ${streamBytes} >>\nstream\n${stream}\nendstream\nendobj\n`,
      );
    });

    const header = '%PDF-1.4\n';
    const chunks: string[] = [header];
    const offsets: number[] = [0];
    let cursor = Buffer.byteLength(header, 'utf8');

    for (const obj of objects) {
      offsets.push(cursor);
      chunks.push(obj);
      cursor += Buffer.byteLength(obj, 'utf8');
    }

    const xrefOffset = cursor;
    const totalObjects = objects.length + 1;
    let xref = `xref\n0 ${totalObjects}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i += 1) {
      const off = offsets[i] ?? 0;
      xref += `${String(off).padStart(10, '0')} 00000 n \n`;
    }

    const trailer = `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    chunks.push(xref, trailer);

    return Buffer.from(chunks.join(''), 'utf8');
  }
}
