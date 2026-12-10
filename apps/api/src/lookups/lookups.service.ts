import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LookupsService {
  constructor(private readonly prismaService: PrismaService) {}

  async getProfileOptions() {
    const [departments, ranks, vesselTypes] = await Promise.all([
      this.prismaService.db.department.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, code: true, name: true, sortOrder: true },
      }),
      this.prismaService.db.rank.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          code: true,
          name: true,
          departmentId: true,
          isCadetOrStudent: true,
          sortOrder: true,
        },
      }),
      this.prismaService.db.vesselType.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, code: true, name: true, category: true, sortOrder: true },
      }),
    ]);

    return {
      departments,
      ranks,
      vesselTypes,
    };
  }
}
