import axios from 'axios';

export async function sendAisensyApiRequest(payload: any) {
  const url = 'https://backend.aisensy.com/campaign/t1/api/v2';
  const headers = {
    'Content-Type': 'application/json',
  };

  return axios.post(url, payload, { headers });
}
