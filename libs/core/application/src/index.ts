import type { DashboardRepository } from '@linguaflow/core/domain';
import type { DashboardSnapshot } from '@linguaflow/shared/types';
export class GetDashboardSnapshot {
  constructor(private readonly repository: DashboardRepository) {}
  execute(userId: string): Promise<DashboardSnapshot> { return this.repository.getSnapshot(userId); }
}
