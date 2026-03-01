import dotenv from 'dotenv';
dotenv.config();

const s3BaseURL = `https://s3.${process.env.S3_REGION}.amazonaws.com/${process.env.S3_BUCKET_NAME}/`;

export const getKeyFromS3Link = (link: string) => {
  return link.replace(s3BaseURL, '');
};

export const s3KeyToLink = (key: string) => {
  return `${s3BaseURL}${getKeyFromS3Link(key)}`;
};
