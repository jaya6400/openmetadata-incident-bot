export interface Incident {
  id: string;
  testName: string;
  tableFqn: string;
  ownerName: string;
  status: string;
  result: string | null;
  timestamp: string;
  slackSent: boolean;
}