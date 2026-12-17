import handler from '../../api/enquiry.js';
import adapter from '../../lib/netlify-adapter.cjs';
export const config={path:'/api/enquiry'};
export default async (request)=>adapter.adapt(handler,request);
