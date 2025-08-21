import axios from 'axios';

// CHIRPS DSS API for drought monitoring
export async function fetchCHIRPSData(
  geometry: any,
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    const response = await axios.get('https://climateserv.servirglobal.net/chirps/submitDataRequest/', {
      params: {
        datatype: 0, // CHIRPS
        begintime: startDate, // MM/DD/YYYY
        endtime: endDate,
        intervaltype: 0, // Daily
        operationtype: 5, // Average
        geometry: JSON.stringify(geometry),
        dateType_Category: 'default'
      },
      timeout: 30000
    });

    return response.data;
  } catch (error) {
    console.error('CHIRPS API error:', error);
    throw new Error('Failed to fetch CHIRPS precipitation data');
  }
}

// Copernicus Data Space Ecosystem access
export async function getCopernicusAccessToken(): Promise<string> {
  const username = process.env.COPERNICUS_USERNAME || process.env.CDSE_USERNAME || "";
  const password = process.env.COPERNICUS_PASSWORD || process.env.CDSE_PASSWORD || "";

  if (!username || !password) {
    throw new Error('Copernicus credentials not configured');
  }

  try {
    const response = await axios.post(
      'https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token',
      new URLSearchParams({
        client_id: 'cdse-public',
        username,
        password,
        grant_type: 'password'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    return response.data.access_token;
  } catch (error) {
    console.error('Copernicus authentication error:', error);
    throw new Error('Failed to authenticate with Copernicus Data Space Ecosystem');
  }
}

export async function fetchSentinelData(
  collection: string,
  bbox: number[],
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    const token = await getCopernicusAccessToken();
    
    const searchUrl = 'https://catalogue.dataspace.copernicus.eu/odata/v1/Products';
    const filter = `Collection/Name eq '${collection}' and OData.CSC.Intersects(area=geography'POLYGON((${bbox[0]} ${bbox[1]},${bbox[2]} ${bbox[1]},${bbox[2]} ${bbox[3]},${bbox[0]} ${bbox[3]},${bbox[0]} ${bbox[1]}))') and ContentDate/Start ge ${startDate}T00:00:00.000Z and ContentDate/Start le ${endDate}T23:59:59.999Z`;

    const response = await axios.get(searchUrl, {
      params: {
        $filter: filter,
        $top: 10,
        $orderby: 'ContentDate/Start desc'
      },
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    return response.data.value;
  } catch (error) {
    console.error('Sentinel data fetch error:', error);
    throw new Error('Failed to fetch Sentinel satellite data');
  }
}

// Calculate Standardized Precipitation Index (SPI)
export function calculateSPI(precipitationData: number[], scale = 3): number[] {
  if (precipitationData.length < scale) {
    return [];
  }

  const spiValues: number[] = [];
  
  for (let i = scale - 1; i < precipitationData.length; i++) {
    const window = precipitationData.slice(i - scale + 1, i + 1);
    const sum = window.reduce((a, b) => a + b, 0);
    
    // Simplified SPI calculation - in production, use proper gamma distribution fitting
    const mean = precipitationData.reduce((a, b) => a + b, 0) / precipitationData.length;
    const stdDev = Math.sqrt(
      precipitationData.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / precipitationData.length
    );
    
    const spi = (sum - (mean * scale)) / (stdDev * Math.sqrt(scale));
    spiValues.push(Math.round(spi * 100) / 100);
  }
  
  return spiValues;
}

export function classifyDrought(spi: number): string {
  if (spi >= 2.0) return 'extremely_wet';
  if (spi >= 1.5) return 'very_wet';
  if (spi >= 1.0) return 'moderately_wet';
  if (spi >= -1.0) return 'normal';
  if (spi >= -1.5) return 'moderate_drought';
  if (spi >= -2.0) return 'severe_drought';
  return 'extreme_drought';
}

// ESA Climate Change Initiative Biomass data access
export async function fetchBiomassData(
  bbox: number[],
  year: number
): Promise<any> {
  try {
    // This would connect to ESA Climate Change Initiative Biomass datasets
    // For now, return mock structure that would be filled with real data
    return {
      biomass: Math.random() * 200, // tonnes per hectare
      year,
      bbox,
      source: 'ESA_CCI_BIOMASS',
      uncertainty: Math.random() * 50
    };
  } catch (error) {
    console.error('Biomass data fetch error:', error);
    throw new Error('Failed to fetch biomass data');
  }
}
