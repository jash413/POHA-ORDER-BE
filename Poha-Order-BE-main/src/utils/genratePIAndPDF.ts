import { ApolloError } from 'apollo-server-express';
import { spawn } from 'child_process';
import dayjs from 'dayjs';
import Docxtemplater from 'docxtemplater';
import {
  ensureDirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'fs-extra';
import mongoose from 'mongoose';
import { join } from 'path';
import PizZip from 'pizzip';
import { OrderModel } from '../modules/Order/order.schema';
import { PartyModel } from '../modules/Party/party.schema';
import { ProductModel } from '../modules/Product/product.schema';
import convertToWords from './numberTowords';

export async function generatePIAndPdf(orderId: string) {
  const order = await OrderModel.findOne(
    { 'orders._id': new mongoose.Types.ObjectId(orderId) },
    {
      'orders.$': 1,
      order_code: 1,
      party_id: 1,
      state: 1,
      createdAt: 1,
    }
  ).lean();

  if (!order) {
    throw new ApolloError('Order not found', 'ORDER_NOT_FOUND');
  }

  const [piOrder] = [...order.orders];
  const productIds = piOrder.products.map((product) => product.product_id);

  const products = await ProductModel.find({
    _id: { $in: productIds },
  }).select('hsn_code slab_rate id');

  const renderedOrder: any = {};

  Object.keys(order).forEach((key) => {
    if (key === 'orders') {
      const modifiedProducts = piOrder.products.map((product) => {
        const pro = products.find((p) => p.id === product.product_id);

        return {
          ...product,
          slab_rate: pro?.slab_rate || 0,
          hsn_code: pro?.hsn_code || '-',
        };
      });
      renderedOrder.orders = [{ ...piOrder, products: modifiedProducts }];
      return;
    } else {
      // @ts-expect-error
      renderedOrder[key] = order[key] || '-';
    }
  });

  const { total_bags, total_bharti, total_weight, sub_total, discount } =
    renderedOrder.orders[0].products.reduce(
      (acc: any, curr: any) => {
        acc.total_bags += curr.bags;
        acc.total_bharti += curr.bharti_type;
        acc.total_weight += curr.weight;
        acc.sub_total += curr.total_price;
        acc.discount += curr.discount_value;

        return acc;
      },
      {
        total_bags: 0,
        total_bharti: 0,
        total_weight: 0,
        sub_total: 0,
        discount: 0,
      }
    );

  const transportCharge = renderedOrder.orders[0].transport.total_price;
  const labourCharge = renderedOrder.orders[0].labour.total_price;

  const total_gst = renderedOrder.orders[0].products.reduce(
    (acc: number, product: any) =>
      acc + (product.total_price * product.slab_rate) / 100,
    0
  );

  let CGST = 0;
  let SGST = 0;
  let IGST = 0;

  const party = await PartyModel.findOne({ _id: order.party_id });

  if (order?.state.toLocaleLowerCase() === 'gujarat') {
    CGST = total_gst / 2;
    SGST = total_gst / 2;
  } else {
    IGST = total_gst;
  }

  const payable_amount_before_roundOff =
    sub_total - discount + transportCharge + labourCharge + CGST + SGST + IGST;

  const [payable_amount1, roundOff] = payable_amount_before_roundOff
    .toFixed(2)
    .split('.');

  const total_amount_after_tax = sub_total + total_gst;

  const total_amount_in_words = convertToWords(payable_amount1);

  const content = readFileSync('./input/Poha_Invoice.docx', 'binary');

  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });

  const res = {
    order_code: renderedOrder.order_code,
    party_name: party?.party_name,
    party_address: party?.address,
    party_gst: party?.gst_number || '-',
    party_contact: party?.party_contact_number,
    party_pan: party?.pan_number || '-',
    party_pincode: party?.pincode,
    createdAt: dayjs(renderedOrder.createdAt).format('DD/MM/YYYY'),
    party_city: party?.city,
    party_state: party?.state,
    payment_type: party?.payment_type,
    products: renderedOrder.orders[0].products.map(
      (product: any, index: number) => ({
        ...product,
        gst_in_rupees: (product.total_price * product.slab_rate) / 100,
        sr_no: index + 1,
      })
    ),
    sub_total,
    labour_charge: labourCharge,
    transport_charge: transportCharge,
    payable_amount: payable_amount1,
    total_amount_after_tax,
    total_bags,
    total_bharti,
    total_weight,
    discount,
    total_amount_in_words,
    total_gst,
    CGST,
    SGST,
    IGST,
    roundOff: `00.${roundOff || '00'}`,
  };

  doc.render(res);
  const docxBuffer = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });

  ensureDirSync('./output');

  const docxFilePath = `./output/${orderId}.docx`;

  writeFileSync(docxFilePath, docxBuffer);
  const pythonProcess = spawn('soffice', [
    '--headless',
    '--convert-to',
    'pdf',
    '--outdir',
    './PiOrders',
    docxFilePath,
  ]);

  await new Promise<void>((resolve, reject) => {
    pythonProcess.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Conversion failed with code ${code}`));
      }
    });
  });

  const downloadUrl = `${process.env.DOMAIN_URL}/static/${orderId}.pdf`;
  const rootPath = process.cwd();
  const newPath = join(rootPath, 'PiOrders', `${orderId}.pdf`);

  unlinkSync(docxFilePath);
  setTimeout(
    () => {
      try {
        unlinkSync(newPath);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.log('Failed to delete file', error);
      }
    },
    10 * 60 * 1000 // 10 minutes
  );

  return { res, downloadUrl };
}
