import { createClient } from '@supabase/supabase-js'

if ((typeof process.env.SUPABASE_URL === 'undefined' || typeof process.env.SUPABASE_SERVICE_ROLE === 'undefined') || (process.env.SUPABASE_URL === '' && process.env.SUPABASE_SERVICE_ROLE === '')) {
    console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE in the .env file')
    process.exit(1)
}

export const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
})

export const createAuthClient = () =>
    createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });
