import { ApolloError } from 'apollo-server-errors';
import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { logger } from '../../logger';
import Context from '../../type/context';
import { generateNewId } from '../../utils/idGenerator';
import { OrderModel } from '../Order/order.schema';
import {
  CreateProductInput,
  ProductModel,
  ProductSearch,
} from './product.schema';

export default class ProductService {
  async createProduct(input: CreateProductInput, context: Context) {
    const { user } = context;
    try {
      logger.info('Creating new product', {
        user_id: user._id,
        user_name: `${user.first_name} ${user.last_name}`,
      });

      const lastProduct = await ProductModel.findOne({}).sort({
        createdAt: -1,
      });
      const lastProductCode = lastProduct ? lastProduct.product_code : 'P00000';
      const newProductCode = generateNewId(lastProductCode);

      const product = await ProductModel.create({
        ...input,
        user_id: user._id,
        created_by: `${user.first_name} ${user.last_name}`,
        product_code: newProductCode,
      });

      logger.info('Product created successfully', {
        product_code: product.product_code,
        created_by: product.created_by,
      });

      return product;
    } catch (error) {
      logger.error('Failed to create product', {
        error: error instanceof Error ? error.message : 'Unknown error',
        input: {
          ...input,
          user_id: user._id,
        },
      });
      throw new ApolloError(
        'Failed to create product',
        'PRODUCT_CREATION_FAILED',
        { error }
      );
    }
  }

  async getProductExcelFile(
    filter?: ProductSearch
  ): Promise<{ downloadUrl: string; fileName: string }> {
    try {
      logger.info('Generating product Excel file', {
        filter: filter || 'no filter',
      });

      // Build query based on filter
      const query: any = {};
      if (filter?.search?.trim()) {
        const searchRegex = new RegExp(filter.search, 'i');
        query.$or = [
          { name: { $regex: searchRegex } },
          { hsn_code: { $regex: searchRegex } },
        ];
      }

      // Fetch products from database
      const products = await ProductModel.find(query).sort({ createdAt: -1 });

      logger.info('Products fetched for Excel export', {
        total_products: products.length,
        filter_applied: !!filter?.search,
      });

      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Products');

      // Set column widths first
      worksheet.columns = [
        { width: 10 }, // S.No.
        { width: 15 }, // Product Code
        { width: 30 }, // Product Name
        { width: 15 }, // HSN Code
        { width: 15 }, // Slab Rate
        { width: 20 }, // Created By
        { width: 20 }, // Created Date
      ];

      // Add header with title
      worksheet.mergeCells('A1:G1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'ALL PRODUCTS REPORT';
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
        'Product Code',
        'Product Name',
        'HSN Code',
        'Slab Rate (%)',
        'Created By',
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
      products.forEach((product, index) => {
        const row = worksheet.addRow([
          index + 1,
          product.product_code || '-',
          product.name || '-',
          product.hsn_code || '-',
          product.slab_rate || 0,
          product.created_by || '-',
          product.createdAt
            ? new Date(product.createdAt).toLocaleDateString('en-IN')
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

      // Ensure export directory exists
      const exportDir = path.join(process.cwd(), 'exports');
      if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir, { recursive: true });
      }

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `products_${timestamp}.xlsx`;
      const filePath = path.join(exportDir, fileName);

      // Write Excel file
      await workbook.xlsx.writeFile(filePath);

      logger.info('Excel file generated successfully', {
        fileName,
        total_products: products.length,
        file_path: filePath,
      });

      // Generate download URL
      const downloadUrl = `${process.env.DOMAIN_URL}/static/exports/${fileName}`;

      // Schedule file deletion after 1 hour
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

  async deleteProduct(
    id: string,
    context: Context
  ): Promise<{ success: boolean; message: string }> {
    const { user } = context;
    try {
      logger.info('Deleting product', {
        product_id: id,
        user_id: user._id,
        user_name: `${user.first_name} ${user.last_name}`,
      });

      const productExists = await ProductModel.findById(id);

      if (!productExists) {
        throw new ApolloError('Product not found', 'PRODUCT_NOT_FOUND');
      }

      // Check if product is used in any order
      const isProductUsedInOrder = await OrderModel.exists({
        'orders.products.product_id': id,
      });

      if (isProductUsedInOrder) {
        logger.warn('Attempted to delete product that is used in orders', {
          product_id: id,
        });

        return {
          success: false,
          message: `Cannot delete product ${productExists?.product_code}: it is used in one or more orders`,
        };
      }

      const product = await ProductModel.findByIdAndDelete(id);

      logger.info('Product deleted successfully', {
        product_code: product?.product_code,
        deleted_by: `${user.first_name} ${user.last_name}`,
      });
      return {
        success: true,
        message: 'Product deleted successfully',
      };
    } catch (error) {
      logger.error('Failed to delete product', {
        error: error instanceof Error ? error.message : 'Unknown error',
        id,
      });
      throw new ApolloError(
        'Failed to delete product',
        'PRODUCT_DELETION_FAILED',
        { error }
      );
    }
  }
}
