import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://apchbjfccreklhiaaagy.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwY2hiamZjY3Jla2xoaWFhYWd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NTEwMTgsImV4cCI6MjA3NTIyNzAxOH0.92SoVXHEvKZJLKxO2iKJoGerrzKTAYqGqN2Q86mKxbc'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
