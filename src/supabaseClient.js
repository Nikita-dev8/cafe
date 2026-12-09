import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wuhhxkuftdnfyajvgpft.supabase.co';
const supabaseKey = 'sb_publishable_LzCmz19GqmvI-viAEvVYOQ_2jqID0m_'

export const supabase = createClient(supabaseUrl, supabaseKey);