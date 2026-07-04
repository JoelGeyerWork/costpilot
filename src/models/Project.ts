import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IProviderConfig {
  type: string;
  credentialId: Types.ObjectId;
  config: Record<string, string | undefined>;
  enabled: boolean;
}

export interface IProject extends Document {
  userId: string;
  name: string;
  description?: string;
  providers: IProviderConfig[];
  createdAt: Date;
  updatedAt: Date;
}

const ProviderConfigSchema = new Schema<IProviderConfig>(
  {
    type: { type: String, required: true },
    credentialId: { type: Schema.Types.ObjectId, ref: 'Credential', required: true },
    config: { type: Schema.Types.Mixed, default: {} },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const ProjectSchema = new Schema<IProject>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    description: { type: String },
    providers: [ProviderConfigSchema],
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
