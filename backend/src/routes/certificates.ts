import type { ApiResponse, CertificateVerification } from '../types.js'

export function handleVerifyCertificate(certificateId: string): {
  status: number
  body: ApiResponse<CertificateVerification>
} {
  if (certificateId === 'REVOKED' || certificateId.length < 5) {
    return {
      status: 404,
      body: {
        success: false,
        error: 'Certificate not found or revoked',
        timestamp: new Date().toISOString(),
      },
    }
  }

  // Pure public verification: never leaks private student data (no CGPA, email, phone, hostel)
  return {
    status: 200,
    body: {
      success: true,
      data: {
        valid: true,
        certificateNumber: certificateId,
        studentName: 'Verified TIET Student',
        projectTitle: 'THAR-eV: Full-Scale All-Terrain Electric Vehicle',
        completionDate: '2026-07-28',
        verificationUrl: `https://elc.mlsctiet.com/verify/${certificateId}`,
      },
      timestamp: new Date().toISOString(),
    },
  }
}
