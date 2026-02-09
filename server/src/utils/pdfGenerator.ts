
import PDFDocument from 'pdfkit';
import { SalarySlipData } from './salaryHelpers';

/**
 * Generate Salary Slip PDF
 * @param data - Salary slip data
 * @returns Promise resolving to PDF buffer
 */
export const generateSalarySlipPDF = (data: SalarySlipData): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const buffers: Buffer[] = [];

            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                const pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });

            doc.on('error', (err) => {
                reject(err);
            });

            // ============================
            // HEADER
            // ============================
            doc
                .fontSize(20)
                .fillColor('#2563eb') // Blue color
                .text(data.company.name, { align: 'center' })
                .fontSize(10)
                .fillColor('#333333')
                .text(data.company.address, { align: 'center' })
                .moveDown();

            doc
                .fontSize(16)
                .text(`Salary Slip for ${data.salary.month} ${data.salary.year}`, { align: 'center', underline: true })
                .moveDown();

            // ============================
            // EMPLOYEE DETAILS
            // ============================
            const startY = doc.y;

            // Left column
            doc.fontSize(10).text('Employee Name:', 50, startY);
            doc.font('Helvetica-Bold').text(data.employee.name, 150, startY);

            doc.font('Helvetica').text('Employee ID:', 50, startY + 15);
            doc.font('Helvetica-Bold').text(data.employee.employeeId, 150, startY + 15);

            doc.font('Helvetica').text('Designation:', 50, startY + 30);
            doc.font('Helvetica-Bold').text(data.employee.designation, 150, startY + 30);

            // Right column
            doc.font('Helvetica').text('Department:', 300, startY);
            doc.font('Helvetica-Bold').text(data.employee.department, 400, startY);

            doc.font('Helvetica').text('Joining Date:', 300, startY + 15);
            doc.font('Helvetica-Bold').text(data.employee.joiningDate, 400, startY + 15);

            if (data.employee.bankDetails) {
                doc.font('Helvetica').text('Bank Account:', 300, startY + 30);
                doc.font('Helvetica-Bold').text(data.employee.bankDetails.accountNumber, 400, startY + 30);
            }

            doc.moveDown(4);

            // ============================
            // ATTENDANCE DETAILS
            // ============================
            const attendanceY = doc.y;
            doc.font('Helvetica-Bold').text('Attendance Details', 50, attendanceY);
            doc.rect(50, attendanceY + 15, 500, 1).fill('#e5e7eb');

            doc.font('Helvetica').text(`Working Days: ${data.salary.workingDays}`, 50, attendanceY + 25);
            doc.text(`Present Days: ${data.salary.presentDays}`, 180, attendanceY + 25);
            doc.text(`Leave Days: ${data.salary.leaveDays}`, 310, attendanceY + 25);
            doc.text(`Unpaid Leave: ${data.salary.unpaidLeaveDays}`, 440, attendanceY + 25);

            doc.moveDown(3);

            // ============================
            // EARNINGS & DEDUCTIONS TABLE
            // ============================
            const tableTop = doc.y;
            const itemMargin = 10;

            // Table Header
            doc.rect(50, tableTop, 250, 20).fill('#f3f4f6').stroke();
            doc.rect(300, tableTop, 250, 20).fill('#f3f4f6').stroke();

            doc.fillColor('black').font('Helvetica-Bold')
                .text('Earnings', 60, tableTop + 5)
                .text('Amount (INR)', 200, tableTop + 5, { width: 90, align: 'right' });

            doc.text('Deductions', 310, tableTop + 5)
                .text('Amount (INR)', 450, tableTop + 5, { width: 90, align: 'right' });

            let loopY = tableTop + 25;
            doc.font('Helvetica');

            // Rows
            const maxRows = Math.max(data.earnings.length, data.deductions.length);

            for (let i = 0; i < maxRows; i++) {
                const earning = data.earnings[i];
                const deduction = data.deductions[i];

                // Earnings column
                if (earning) {
                    doc.text(earning.name, 60, loopY);
                    doc.text(earning.amount.toLocaleString('en-IN'), 200, loopY, { width: 90, align: 'right' });
                }

                // Deductions column
                if (deduction) {
                    doc.text(deduction.name, 310, loopY);
                    doc.text(deduction.amount.toLocaleString('en-IN'), 450, loopY, { width: 90, align: 'right' });
                }

                loopY += 20;
            }

            // Total Row
            doc.rect(50, loopY, 500, 1).fill('#333');
            loopY += 10;

            doc.font('Helvetica-Bold');
            doc.text('Total Earnings', 60, loopY);
            doc.text(data.summary.grossSalary.toLocaleString('en-IN'), 200, loopY, { width: 90, align: 'right' });

            doc.text('Total Deductions', 310, loopY);
            doc.text(data.summary.totalDeductions.toLocaleString('en-IN'), 450, loopY, { width: 90, align: 'right' });

            doc.moveDown(3);

            // Net Salary Box
            const netSalaryY = doc.y + 20;
            doc.rect(50, netSalaryY, 500, 40).fill('#f0fdf4').stroke('#16a34a');

            doc.fillColor('#166534').fontSize(12)
                .text('NET SALARY PAYABLE', 70, netSalaryY + 12);

            doc.fontSize(14).font('Helvetica-Bold')
                .text(`INR ${data.summary.netSalary.toLocaleString('en-IN')}`, 300, netSalaryY + 10, { align: 'right', width: 230 });

            doc.moveDown(4);

            // ============================
            // FOOTER
            // ============================
            doc.fillColor('#666').fontSize(10).font('Helvetica');

            if (data.payment.status === 'paid') {
                doc.text(`Payment Date: ${data.payment.date || '-'}`, 50, doc.y);
                doc.text(`Payment Method: ${data.payment.method || '-'}`, 300, doc.y - 12);
                // Adjust Y manually because text moves it down
            }

            doc.moveDown(2);
            doc.fontSize(8).text('This is a computer-generated document and does not require a signature.', { align: 'center' });
            doc.text(`Generated on: ${data.generatedOn}`, { align: 'center' });

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};
