/**
 * Salary Helper Utilities
 * 
 * Utility functions for salary calculations:
 * - Gross/Net salary calculation
 * - Tax and deduction calculations
 * - Currency formatting
 * - Salary slip generation
 */

// =====================================
// INTERFACES
// =====================================

export interface SalaryComponent {
    name: string;
    amount: number;
}

export interface SalaryComponents {
    basicSalary: number;
    houseRentAllowance: number;
    medicalAllowance: number;
    transportAllowance: number;
    otherAllowances: number;
}

export interface SalaryDeduction {
    name: string;
    amount: number;
}

export interface SalaryDeductions {
    providentFund: number;
    professionalTax: number;
    incomeTax: number;
    otherDeductions: number;
}

export interface SalarySlipData {
    company: {
        name: string;
        address: string;
        logo?: string;
    };
    employee: {
        name: string;
        employeeId: string;
        designation: string;
        department: string;
        email: string;
        joiningDate: string;
        bankDetails?: {
            bankName: string;
            accountNumber: string;
            ifscCode: string;
        };
    };
    salary: {
        month: string;
        year: number;
        workingDays: number;
        presentDays: number;
        leaveDays: number;
        unpaidLeaveDays: number;
    };
    earnings: SalaryComponent[];
    deductions: SalaryDeduction[];
    summary: {
        grossSalary: number;
        totalDeductions: number;
        netSalary: number;
    };
    payment: {
        status: string;
        date?: string;
        method?: string;
        transactionId?: string;
    };
    generatedOn: string;
}

// =====================================
// SALARY CALCULATIONS
// =====================================

/**
 * Calculate gross salary from components object
 */
export const calculateGrossSalary = (components: SalaryComponents): number => {
    return (
        (components.basicSalary || 0) +
        (components.houseRentAllowance || 0) +
        (components.medicalAllowance || 0) +
        (components.transportAllowance || 0) +
        (components.otherAllowances || 0)
    );
};

/**
 * Calculate net salary (gross - deductions object)
 */
export const calculateNetSalary = (
    grossSalary: number,
    deductions: SalaryDeductions
): number => {
    const totalDeductions = calculateTotalDeductions(deductions);
    return Math.max(0, grossSalary - totalDeductions);
};

/**
 * Calculate total deductions
 */
export const calculateTotalDeductions = (deductions: SalaryDeductions): number => {
    return (
        (deductions.providentFund || 0) +
        (deductions.professionalTax || 0) +
        (deductions.incomeTax || 0) +
        (deductions.otherDeductions || 0)
    );
};

/**
 * Calculate Provident Fund (12% of basic salary)
 * Both employee and employer contribution
 */
export const calculatePF = (basicSalary: number): { employee: number; employer: number; total: number } => {
    const rate = 0.12; // 12%
    const employeeContribution = Math.round(basicSalary * rate);
    const employerContribution = Math.round(basicSalary * rate);

    return {
        employee: employeeContribution,
        employer: employerContribution,
        total: employeeContribution + employerContribution,
    };
};

/**
 * Calculate ESI (Employee State Insurance)
 * Employee: 0.75%, Employer: 3.25%
 * Only applicable if gross salary <= 21000
 */
export const calculateESI = (grossSalary: number): { employee: number; employer: number; total: number } => {
    if (grossSalary > 21000) {
        return { employee: 0, employer: 0, total: 0 };
    }

    const employeeRate = 0.0075; // 0.75%
    const employerRate = 0.0325; // 3.25%

    return {
        employee: Math.round(grossSalary * employeeRate),
        employer: Math.round(grossSalary * employerRate),
        total: Math.round(grossSalary * (employeeRate + employerRate)),
    };
};

/**
 * Calculate Professional Tax (state-dependent, simplified)
 * Standard: ₹200/month for salary > ₹10,000
 */
export const calculateProfessionalTax = (grossSalary: number): number => {
    if (grossSalary <= 10000) return 0;
    if (grossSalary <= 15000) return 150;
    return 200;
};

/**
 * Calculate TDS (Tax Deducted at Source) - Simplified
 * Based on annual income tax slabs (New Regime 2023-24)
 */
export const calculateTDS = (annualGrossSalary: number): { monthly: number; annual: number } => {
    let tax = 0;

    // Standard deduction of ₹50,000 under new regime
    const taxableIncome = Math.max(0, annualGrossSalary - 50000);

    // New Tax Regime slabs (2023-24)
    if (taxableIncome <= 300000) {
        tax = 0;
    } else if (taxableIncome <= 600000) {
        tax = (taxableIncome - 300000) * 0.05;
    } else if (taxableIncome <= 900000) {
        tax = 15000 + (taxableIncome - 600000) * 0.10;
    } else if (taxableIncome <= 1200000) {
        tax = 45000 + (taxableIncome - 900000) * 0.15;
    } else if (taxableIncome <= 1500000) {
        tax = 90000 + (taxableIncome - 1200000) * 0.20;
    } else {
        tax = 150000 + (taxableIncome - 1500000) * 0.30;
    }

    // Add 4% cess
    tax = tax * 1.04;

    return {
        annual: Math.round(tax),
        monthly: Math.round(tax / 12),
    };
};

/**
 * Calculate salary based on attendance
 */
export const calculateSalaryForAttendance = (
    baseSalary: number,
    workingDays: number,
    presentDays: number,
    paidLeaveDays: number = 0
): number => {
    const effectiveDays = presentDays + paidLeaveDays;
    const perDaySalary = baseSalary / workingDays;
    return Math.round(perDaySalary * effectiveDays);
};

/**
 * Get default salary components based on CTC
 */
export const getDefaultSalaryComponents = (ctc: number): SalaryComponent[] => {
    const basicPercent = 0.40; // 40% of CTC
    const hraPercent = 0.20; // 20% of CTC (50% of basic)
    const specialAllowancePercent = 0.30; // 30% of CTC
    const pfPercent = 0.12; // 12% employer contribution

    const basic = Math.round(ctc * basicPercent / 12);
    const hra = Math.round(ctc * hraPercent / 12);
    const specialAllowance = Math.round(ctc * specialAllowancePercent / 12);
    const conveyance = Math.round((ctc * 0.05) / 12); // 5% of CTC
    const medical = Math.round((ctc * 0.03) / 12); // 3% of CTC

    return [
        { name: 'Basic Salary', amount: basic },
        { name: 'HRA', amount: hra },
        { name: 'Special Allowance', amount: specialAllowance },
        { name: 'Conveyance Allowance', amount: conveyance },
        { name: 'Medical Allowance', amount: medical },
    ];
};

/**
 * Get default deductions based on salary components
 */
export const getDefaultDeductions = (
    basicSalary: number,
    grossSalary: number
): SalaryDeduction[] => {
    const pf = calculatePF(basicSalary);
    const professionalTax = calculateProfessionalTax(grossSalary);
    const annualGross = grossSalary * 12;
    const tds = calculateTDS(annualGross);

    const deductions: SalaryDeduction[] = [
        { name: 'Provident Fund (Employee)', amount: pf.employee },
    ];

    if (professionalTax > 0) {
        deductions.push({ name: 'Professional Tax', amount: professionalTax });
    }

    if (tds.monthly > 0) {
        deductions.push({ name: 'TDS', amount: tds.monthly });
    }

    return deductions;
};

// =====================================
// FORMATTING UTILITIES
// =====================================

/**
 * Format amount as INR currency
 */
export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

/**
 * Format amount with Indian numbering system (lakhs, crores)
 */
export const formatIndianNumber = (amount: number): string => {
    return new Intl.NumberFormat('en-IN').format(amount);
};

/**
 * Get month name from month number
 */
export const getMonthName = (month: number): string => {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return months[month - 1] || '';
};

// =====================================
// SALARY SLIP GENERATION
// =====================================

/**
 * Generate salary slip data for PDF/display
 */
export const generateSalarySlipData = (
    salary: {
        month: number;
        year: number;
        components: SalaryComponents; // Changed to Object
        deductions: SalaryDeductions; // Changed to Object
        grossSalary: number;
        netSalary: number;
        paymentStatus: string;
        paymentDate?: Date;
        paymentMethod?: string;
        transactionId?: string;
        attendanceDetails?: {
            workingDays: number;
            presentDays: number;
            leaveDays: number;
            unpaidLeaveDays: number;
        };
    },
    employee: {
        firstName: string;
        lastName: string;
        employeeId: string;
        designation: string;
        department: string;
        email: string;
        joiningDate: Date;
        bankDetails?: {
            bankName: string;
            accountNumber: string;
            ifscCode: string;
        };
    },
    company: {
        name: string;
        address: string;
        logo?: string;
    } = {
            name: 'Dayflow HRMS',
            address: 'Your Company Address',
        }
): SalarySlipData => {
    const totalDeductions = calculateTotalDeductions(salary.deductions);

    return {
        company,
        employee: {
            name: `${employee.firstName} ${employee.lastName}`,
            employeeId: employee.employeeId,
            designation: employee.designation,
            department: employee.department,
            email: employee.email,
            joiningDate: employee.joiningDate.toLocaleDateString('en-IN'),
            bankDetails: employee.bankDetails,
        },
        salary: {
            month: getMonthName(salary.month),
            year: salary.year,
            workingDays: salary.attendanceDetails?.workingDays || 0,
            presentDays: salary.attendanceDetails?.presentDays || 0,
            leaveDays: salary.attendanceDetails?.leaveDays || 0,
            unpaidLeaveDays: salary.attendanceDetails?.unpaidLeaveDays || 0,
        },
        earnings: [
            { name: 'Basic Salary', amount: salary.components.basicSalary },
            { name: 'HRA', amount: salary.components.houseRentAllowance },
            { name: 'Medical Allowance', amount: salary.components.medicalAllowance },
            { name: 'Transport Allowance', amount: salary.components.transportAllowance },
            { name: 'Other Allowances', amount: salary.components.otherAllowances }
        ],
        deductions: [
            { name: 'Provident Fund', amount: salary.deductions.providentFund },
            { name: 'Professional Tax', amount: salary.deductions.professionalTax },
            { name: 'Income Tax (TDS)', amount: salary.deductions.incomeTax },
            { name: 'Other Deductions', amount: salary.deductions.otherDeductions }
        ],
        summary: {
            grossSalary: salary.grossSalary,
            totalDeductions,
            netSalary: salary.netSalary,
        },
        payment: {
            status: salary.paymentStatus,
            date: salary.paymentDate?.toLocaleDateString('en-IN'),
            method: salary.paymentMethod,
            transactionId: salary.transactionId,
        },
        generatedOn: new Date().toLocaleDateString('en-IN'),
    };
};

/**
 * Generate salary slip HTML for PDF conversion
 */
export const generateSalarySlipHTML = (data: SalarySlipData): string => {
    const earningsRows = data.earnings
        .map((e) => `<tr><td>${e.name}</td><td class="amount">${formatCurrency(e.amount)}</td></tr>`)
        .join('');

    const deductionsRows = data.deductions
        .map((d) => `<tr><td>${d.name}</td><td class="amount">${formatCurrency(d.amount)}</td></tr>`)
        .join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; }
        .company-name { font-size: 24px; font-weight: bold; color: #2563eb; }
        .slip-title { font-size: 18px; margin-top: 10px; }
        .section { margin: 20px 0; }
        .section-title { font-weight: bold; background: #f3f4f6; padding: 5px; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 8px; border: 1px solid #ddd; }
        .amount { text-align: right; }
        .total-row { font-weight: bold; background: #e5e7eb; }
        .employee-info { display: flex; justify-content: space-between; }
        .info-block { width: 48%; }
        .info-row { display: flex; margin: 5px 0; }
        .label { width: 40%; color: #666; }
        .value { width: 60%; font-weight: 500; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">${data.company.name}</div>
        <div>${data.company.address}</div>
        <div class="slip-title">Salary Slip for ${data.salary.month} ${data.salary.year}</div>
      </div>
      
      <div class="section employee-info">
        <div class="info-block">
          <div class="info-row"><span class="label">Employee Name:</span><span class="value">${data.employee.name}</span></div>
          <div class="info-row"><span class="label">Employee ID:</span><span class="value">${data.employee.employeeId}</span></div>
          <div class="info-row"><span class="label">Designation:</span><span class="value">${data.employee.designation}</span></div>
          <div class="info-row"><span class="label">Department:</span><span class="value">${data.employee.department}</span></div>
        </div>
        <div class="info-block">
          <div class="info-row"><span class="label">Working Days:</span><span class="value">${data.salary.workingDays}</span></div>
          <div class="info-row"><span class="label">Present Days:</span><span class="value">${data.salary.presentDays}</span></div>
          <div class="info-row"><span class="label">Leave Days:</span><span class="value">${data.salary.leaveDays}</span></div>
          <div class="info-row"><span class="label">Unpaid Leave:</span><span class="value">${data.salary.unpaidLeaveDays}</span></div>
        </div>
      </div>
      
      <div class="section">
        <table>
          <tr>
            <th colspan="2">Earnings</th>
            <th colspan="2">Deductions</th>
          </tr>
          <tr>
            <td style="width:35%"><strong>Description</strong></td>
            <td style="width:15%"><strong>Amount</strong></td>
            <td style="width:35%"><strong>Description</strong></td>
            <td style="width:15%"><strong>Amount</strong></td>
          </tr>
          ${data.earnings.map((e, i) => {
        const d = data.deductions[i] || { name: '', amount: 0 };
        return `<tr>
              <td>${e.name}</td>
              <td class="amount">${formatCurrency(e.amount)}</td>
              <td>${d.name}</td>
              <td class="amount">${d.amount ? formatCurrency(d.amount) : '-'}</td>
            </tr>`;
    }).join('')}
          <tr class="total-row">
            <td>Total Earnings</td>
            <td class="amount">${formatCurrency(data.summary.grossSalary)}</td>
            <td>Total Deductions</td>
            <td class="amount">${formatCurrency(data.summary.totalDeductions)}</td>
          </tr>
        </table>
      </div>
      
      <div class="section">
        <table>
          <tr class="total-row">
            <td>Net Salary</td>
            <td class="amount" style="font-size: 18px;">${formatCurrency(data.summary.netSalary)}</td>
          </tr>
        </table>
      </div>
      
      ${data.payment.status === 'paid' ? `
      <div class="section">
        <div class="section-title">Payment Details</div>
        <div class="info-row"><span class="label">Payment Date:</span><span class="value">${data.payment.date}</span></div>
        <div class="info-row"><span class="label">Payment Method:</span><span class="value">${data.payment.method}</span></div>
        ${data.payment.transactionId ? `<div class="info-row"><span class="label">Transaction ID:</span><span class="value">${data.payment.transactionId}</span></div>` : ''}
      </div>
      ` : ''}
      
      <div class="footer">
        <p>This is a computer-generated salary slip and does not require a signature.</p>
        <p>Generated on: ${data.generatedOn}</p>
      </div>
    </body>
    </html>
  `;
};

export default {
    calculateGrossSalary,
    calculateNetSalary,
    calculateTotalDeductions,
    calculatePF,
    calculateESI,
    calculateProfessionalTax,
    calculateTDS,
    calculateSalaryForAttendance,
    getDefaultSalaryComponents,
    getDefaultDeductions,
    formatCurrency,
    formatIndianNumber,
    getMonthName,
    generateSalarySlipData,
    generateSalarySlipHTML,
};
