export function mapPersonalInfoToFields(personalInfo, formFields) {
  const filled = {}
  const infoMap = {
    'full name': personalInfo.fullName,
    'name': personalInfo.fullName,
    'email': personalInfo.email,
    'e-mail': personalInfo.email,
    'phone': personalInfo.phone,
    'mobile': personalInfo.phone,
    'telephone': personalInfo.phone,
    'date of birth': personalInfo.dob,
    'dob': personalInfo.dob,
    'birth': personalInfo.dob,
    'address': personalInfo.address,
    'city': personalInfo.city,
    'state': personalInfo.state,
    'pin': personalInfo.pincode,
    'pin code': personalInfo.pincode,
    'pincode': personalInfo.pincode,
    'zip': personalInfo.pincode,
    'gender': personalInfo.gender,
    'sex': personalInfo.gender,
    'nationality': personalInfo.nationality,
    'pan': personalInfo.panNumber,
    'pan number': personalInfo.panNumber,
    'pan no': personalInfo.panNumber,
    'aadhaar': personalInfo.aadhaarNumber,
    'aadhar': personalInfo.aadhaarNumber,
  }

  for (const field of formFields) {
    const label = field.label.toLowerCase()
    for (const [key, value] of Object.entries(infoMap)) {
      if (label.includes(key) && value) {
        filled[field.id] = value
        break
      }
    }
  }

  return filled
}
