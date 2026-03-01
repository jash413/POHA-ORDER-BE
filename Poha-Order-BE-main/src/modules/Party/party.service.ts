import { ApolloError } from 'apollo-server-core';
import ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../../logger';
import { generateNewId } from '../../utils/idGenerator';
import {
  AddEditPartyInput,
  Party,
  PartyFilter,
  PartyModel,
} from './party.schema';

class PartyService {
  async addParty(input: AddEditPartyInput, ctx: any): Promise<Party> {
    try {
      const { user } = ctx;
      logger.info('Creating new party', {
        user_id: user._id,
        user_name: `${user.first_name} ${user.last_name}`,
        party_name: input.party_name,
      });

      const lastParty = await PartyModel.findOne({}).sort({ createdAt: -1 });
      const lastPartyCode = lastParty ? lastParty.party_code : 'PA0000';

      const newPartyCode = generateNewId(lastPartyCode);

      // Create a new party
      const party = await PartyModel.create({
        ...input,
        user_id: user._id,
        party_code: newPartyCode,
      });

      logger.info('Party created successfully', {
        party_code: party.party_code,
        party_name: party.party_name,
      });
      return party;
    } catch (error) {
      logger.error('Failed to create party', {
        error: error instanceof Error ? error.message : 'Unknown error',
        input,
      });
      throw new ApolloError('Failed to create party', 'PARTY_CREATION_FAILED', {
        error,
      });
    }
  }

  async getPartyById(id: string) {
    logger.info('Fetching party by ID', { party_id: id });

    const party = await PartyModel.findById(id);
    if (!party) {
      logger.warn('Party not found', { party_id: id });
      throw new ApolloError('Party not found', 'PARTY_NOT_FOUND');
    }

    logger.info('Party found', {
      party_id: id,
      party_code: party.party_code,
      party_name: party.party_name,
    });
    return party;
  }
  async updateParty(input: AddEditPartyInput) {
    try {
      logger.info('Updating party', {
        party_id: input.id,
        update_data: input,
      });

      const party = await PartyModel.findById(input.id);
      if (!party) {
        logger.warn('Party not found during update', { party_id: input.id });
        throw new ApolloError('Party not found', 'PARTY_NOT_FOUND');
      }

      const updatedData = { ...party.toObject(), ...input };
      const updatedParty = await PartyModel.findByIdAndUpdate(
        input.id,
        updatedData,
        { new: true }
      );

      logger.info('Party updated successfully', {
        party_id: input.id,
        party_code: updatedParty?.party_code,
        party_name: updatedParty?.party_name,
      });

      return updatedParty;
    } catch (error: any) {
      logger.error('Failed to update party', {
        error: error instanceof Error ? error.message : 'Unknown error',
        party_id: input.id,
      });
      throw new ApolloError(error.message, 'PARTY_UPDATE_FAILED');
    }
  }

  async getPartyExcelFile(
    filter?: PartyFilter
  ): Promise<{ downloadUrl: string; fileName: string }> {
    try {
      logger.info('Generating party Excel file', {
        filter: filter || 'no filter',
      });

      // Build query based on filter
      const query: any = {};
      if (filter?.search?.trim()) {
        const searchRegex = new RegExp(filter.search, 'i');
        query.$or = [{ party_name: { $regex: searchRegex } }];
      }

      // Fetch parties from database
      const parties = await PartyModel.find(query).sort({ createdAt: -1 });

      logger.info('Parties fetched for Excel export', {
        total_parties: parties.length,
        filter_applied: !!filter?.search,
      });

      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Parties');

      // Set column widths first
      worksheet.columns = [
        { width: 10 }, // S.No.
        { width: 15 }, // Party Code
        { width: 30 }, // Party Name
        { width: 20 }, // Contact Number
        { width: 40 }, // Address
        { width: 15 }, // Payment Type
        { width: 20 }, // Created Date
      ];

      // Add header with title
      worksheet.mergeCells('A1:G1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'ALL PARTIES REPORT';
      titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      };

      // Add export date
      worksheet.mergeCells('A2:G2');
      const dateCell = worksheet.getCell('A2');
      const exportDate = new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      dateCell.value = `Exported on: ${exportDate}`;
      dateCell.font = { bold: true, size: 12 };
      dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
      dateCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE7E6E6' },
      };

      // Add empty row for spacing
      worksheet.addRow([]);

      // Add column headers (row 4)
      const headerRow = worksheet.addRow([
        'S.No.',
        'Party Code',
        'Party Name',
        'Party Contact No.',
        'Contact Person to',
        'Contact Person Number',
        'Address',
        'Pin Code',
        'City',
        'State',
        'Tax Category',
        'GST Number',
        'Udyam Number',
        'PAN Number',
        'Payment Type',
        'Created Date',
      ]);

      // Style header row
      headerRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0E0E0' },
        };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });

      // Add data rows
      parties.forEach((party, index) => {
        const row = worksheet.addRow([
          index + 1,
          party.party_code || '-',
          party.party_name || '-',
          party.party_contact_number || '-',
          party.contact_person_name || '-',
          party.contact_person_name || '-',
          party.address || '-',
          party.pincode || '-',
          party.city || '-',
          party.state || '-',
          party.tax_category || '-',
          party.gst_number || '-',
          party.udyam_number || '-',
          party.pan_number || '-',
          party.payment_type || '-',
          (party as any).createdAt
            ? new Date((party as any).createdAt).toLocaleDateString('en-IN')
            : '-',
        ]);

        // Style data rows
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          };
        });
      });

      // Generate unique filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `parties-export-${timestamp}.xlsx`;
      const filePath = path.join(process.cwd(), 'exports', fileName);

      // Write Excel file
      await workbook.xlsx.writeFile(filePath);

      logger.info('Excel file generated successfully', {
        fileName,
        total_parties: parties.length,
      });

      const downloadUrl = `${process.env.DOMAIN_URL}/static/exports/${fileName}`;

      // Set up file deletion after 1 hour
      setTimeout(
        () => {
          try {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
              logger.info('Excel file deleted after timeout', { fileName });
            }
          } catch (error) {
            logger.error('Failed to delete Excel file', {
              fileName,
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        },
        10 * 60 * 1000
      ); // 10 minutes

      return {
        downloadUrl,
        fileName,
      };
    } catch (error) {
      logger.error('Failed to generate Excel file', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filter,
      });
      throw new ApolloError(
        'Failed to generate Excel file',
        'EXCEL_GENERATION_FAILED',
        { error }
      );
    }
  }
}

export default PartyService;
