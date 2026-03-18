import { NextResponse } from 'next/server'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export async function GET(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/')
  const url = `${API_BASE_URL}/api/v1/${path}`
  
  const token = request.headers.get('authorization')
  
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token } : {}),
      },
    })
    
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    return NextResponse.json({ code: 500, message: 'API请求失败' }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/')
  const url = `${API_BASE_URL}/api/v1/${path}`
  
  const token = request.headers.get('authorization')
  const body = await request.json()
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token } : {}),
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    return NextResponse.json({ code: 500, message: 'API请求失败' }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/')
  const url = `${API_BASE_URL}/api/v1/${path}`
  
  const token = request.headers.get('authorization')
  const body = await request.json()
  
  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token } : {}),
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    return NextResponse.json({ code: 500, message: 'API请求失败' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/')
  const url = `${API_BASE_URL}/api/v1/${path}`
  
  const token = request.headers.get('authorization')
  
  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token } : {}),
      },
    })
    
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    return NextResponse.json({ code: 500, message: 'API请求失败' }, { status: 500 })
  }
}
