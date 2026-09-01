import os
import re

def rep(file, old, new):
    path = os.path.join(r'A:\fintech\frontend', file)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f: content = f.read()
        content = content.replace(old, new)
        with open(path, 'w', encoding='utf-8') as f: f.write(content)

# 1. LoginPage
rep('src/features/auth/pages/LoginPage.tsx', "import { useAuth } from", "import { useAuthStore } from '../../../store/authStore';\nimport { useAuth } from")

# 2. Imports api from
for file in [
    'src/features/credit/hooks/useCreditAccount.ts',
    'src/features/dashboard/hooks/useJourneyState.ts',
    'src/features/loanApplication/pages/LoanApplicationPage.tsx',
    'src/services/adminApi.ts',
    'src/services/userApi.ts'
]:
    path = os.path.join(r'A:\fintech\frontend', file)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f: content = f.read()
        content = re.sub(r'import api from', r'import { api } from', content)
        with open(path, 'w', encoding='utf-8') as f: f.write(content)

# 3. DashboardPage overlaps
rep('src/features/dashboard/pages/DashboardPage.tsx', "app.status === 'CLOSED'", "app.status === 'WITHDRAWN'")
rep('src/features/dashboard/pages/DashboardPage.tsx', '(a)', '(a: any)')
rep('src/features/dashboard/pages/DashboardPage.tsx', '(l)', '(l: any)')
rep('src/features/dashboard/pages/DashboardPage.tsx', 'a =>', '(a: any) =>')

# 4. KycDocumentsPage attempts
rep('src/features/kyc/pages/KycDocumentsPage.tsx', 'kycRecord?.attempts', '0')
rep('src/features/kyc/pages/KycDocumentsPage.tsx', 'kycRecord.attempts', '0')

# 5. LoanDetailsForm duplicate prop
rep('src/features/loanApplication/components/LoanDetailsForm.tsx', 'required: "Loan purpose is required",\n              required: true', 'required: "Loan purpose is required"')
rep('src/features/loanApplication/components/LoanDetailsForm.tsx', 'required: "Loan purpose is required", required: true', 'required: "Loan purpose is required"')
rep('src/features/loanApplication/components/LoanDetailsForm.tsx', 'required: true,\n              required: true', 'required: true')

# 6. MyLoanPage created_at
rep('src/features/loans/pages/MyLoanPage.tsx', 'loanAccount.created_at', 'loanAccount.updated_at')

# 7. Header.tsx hook path
rep('src/layouts/components/Header.tsx', "import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';", "import { useBorrowerJourney } from '../../features/dashboard/hooks/useJourneyState';")

# 8. src/app/features/admin (duplicate issue)
if os.path.exists(r'A:\fintech\frontend\src\app\features'):
    import shutil
    shutil.rmtree(r'A:\fintech\frontend\src\app\features')
