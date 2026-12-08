import {NextResponse} from 'next/server'

const FEEDBACK_TO=process.env.FEEDBACK_TO_EMAIL

export async function POST(request:Request){
  try{
    const body=await request.json()
    const email=typeof body.email==='string'?body.email.trim():''
    const subject=typeof body.subject==='string'?body.subject.trim():''
    const message=typeof body.message==='string'?body.message.trim():''
    if(email.length>254||subject.length<2||subject.length>120||message.length<5||message.length>5000){
      return NextResponse.json({error:'Please check the email, subject, and message length.'},{status:400})
    }
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      return NextResponse.json({error:'Please enter a valid email address.'},{status:400})
    }
    const apiKey=process.env.RESEND_API_KEY
    const from=process.env.FEEDBACK_FROM_EMAIL
    if(!apiKey||!from||!FEEDBACK_TO){
      return NextResponse.json({error:'Feedback email is not configured yet. Admin must add the email service settings in Vercel.'},{status:503})
    }
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
      body:JSON.stringify({
        from,
        to:[FEEDBACK_TO],
        reply_to:email||undefined,
        subject:'YS FM Feedback: '+subject,
        text:'YS FM 107.1 Website Feedback\n\nFrom: '+(email||'Not provided')+'\nSubject: '+subject+'\n\n'+message
      }),
      signal:AbortSignal.timeout(12000)
    })
    if(!response.ok){
      const details=await response.text().catch(()=>'')
      console.error('Feedback email provider error',response.status,details.slice(0,500))
      return NextResponse.json({error:'Email delivery failed. Please try again later.'},{status:502})
    }
    return NextResponse.json({ok:true})
  }catch(error){
    console.error('Feedback submission failed',error)
    return NextResponse.json({error:'Invalid request or email service unavailable.'},{status:400})
  }
}
