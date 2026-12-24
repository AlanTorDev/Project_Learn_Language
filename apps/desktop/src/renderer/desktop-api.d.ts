interface Window { linguaFlowDesktop: { syncNow(accountId: string): Promise<{ accepted: boolean; accountId: string }> }; }
