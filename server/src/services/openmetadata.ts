import axios from 'axios';

const OPMD_BASE_URL = process.env.OPMD_URL;
const OPMD_TOKEN = process.env.OPMD_JWT_TOKEN;

export const getOwnerFromTable = async (testCaseFqn: string) => {
  const parts = testCaseFqn.split('.');
  const tableFqn = parts.slice(0, -1).join('.');

  try {
    const response = await axios.get(
      `${OPMD_BASE_URL}/api/v1/tables/name/${tableFqn}`,
      {
        params: { fields: 'owners' },
        headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
      }
    );
    const table = response.data;
    const owner = table.owners?.[0] || table.owner || null;
    console.log(`   Table API owner: ${JSON.stringify(owner)}`);
    return {
      owner: owner || {
        displayName: 'Data Owner',
        name: 'dataowner',
        email: process.env.OWNER_EMAIL || null,
      },
      entityLink: `<#E::table::${tableFqn}>`,
      tableFqn,
    };
  } catch {
    console.warn('Tables API failed — using mock owner');
    return {
      owner: {
        displayName: 'Data Owner',
        name: 'dataowner',
        email: process.env.OWNER_EMAIL || null,
      },
      entityLink: `<#E::table::${tableFqn}>`,
      tableFqn,
    };
  }
};

export const getTestCaseDetails = async (fqn: string) => {
  try {
    const response = await axios.get(
      `${OPMD_BASE_URL}/api/v1/testCases/name/${fqn}`,
      {
        params: { fields: 'owner,testDefinition,entityLink' },
        headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
      }
    );
    return response.data;
  } catch {
    console.warn('testCases API unavailable — falling back to tables API');
    return await getOwnerFromTable(fqn);
  }
};

export const getTableDetails = async (tableFqn: string) => {
  const response = await axios.get(
    `${OPMD_BASE_URL}/api/v1/tables/name/${tableFqn}`,
    {
      params: { fields: 'owners,tags,description,testSuite' },
      headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
    }
  );
  return response.data;
};

export const getTableLineage = async (tableFqn: string) => {
  const response = await axios.get(
    `${OPMD_BASE_URL}/api/v1/lineage/table/name/${tableFqn}`,
    {
      params: { upstreamDepth: 2, downstreamDepth: 2 },
      headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
    }
  );
  return response.data;
};