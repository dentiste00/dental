import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://apchbjfccreklhiaaagy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwY2hiamZjY3Jla2xoaWFhYWd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NTEwMTgsImV4cCI6MjA3NTIyNzAxOH0.92SoVXHEvKZJLKxO2iKJoGerrzKTAYqGqN2Q86mKxbc';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAuth() {
  console.log('🔐 Testing Supabase Authentication...');

  try {
    // Test signup first
    console.log('📝 Testing signup...');
    const email = 'ikram@cabinet.com';
    const password = 'jaddi95';

    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (signupError) {
      console.log('❌ Signup error:', signupError.message);
    } else {
      console.log('✅ Signup successful:', signupData.user?.email);
    }

    // Test signin
    console.log('🔑 Testing signin...');
    const { data: signinData, error: signinError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signinError) {
      console.log('❌ Signin error:', signinError.message);
    } else {
      console.log('✅ Signin successful:', signinData.user?.email);
      console.log('🔑 Session created');
    }

  } catch (error) {
    console.error('❌ Auth test failed:', error);
  }
}

testAuth();
