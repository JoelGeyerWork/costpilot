import mongoose, { Schema, Document } from 'mongoose';

export interface ICredential extends Document {
  userId: string;
  name: string;
  provider: string;
  encryptedData: string;
  iv: string;
  authTag: string;
  createdAt: Date;
  updatedAt: Date;
}

const CredentialSchema = new Schema<ICredential>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    provider: { type: String, required: true },
    encryptedData: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Credential ||
  mongoose.model<ICredential>('Credential', CredentialSchema);
