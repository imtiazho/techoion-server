import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  actorId: { type: String, required: true },
  actorEmail: { type: String, required: true },
  action: { type: String, required: true, maxlength: 80 },
  entityType: { type: String, required: true, maxlength: 60 },
  entityId: { type: String, maxlength: 120 },
  summary: { type: String, required: true, maxlength: 400 },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true });

schema.index({ createdAt: -1 });
export default mongoose.model('AdminAuditLog', schema);
