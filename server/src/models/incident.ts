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

const incidents: Incident[] = [];

export const addIncident = (incident: Omit<Incident, 'id' | 'timestamp'>) => {
  incidents.unshift({
    ...incident,
    id: Math.random().toString(36).slice(2),
    timestamp: new Date().toISOString(),
  });
  if (incidents.length > 50) incidents.pop();
};

export const getIncidents = () => incidents;