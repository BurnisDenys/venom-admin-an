import { isPostgresConfigured } from "./pg-pool";
import { PostgresClinicRepository } from "./postgres-repository";
import { JsonClinicRepository, type ClinicRepository } from "./repository";

const pgRepo = new PostgresClinicRepository();
const jsonRepo = new JsonClinicRepository();

export function getRepository(): ClinicRepository {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return jsonRepo;
  }
  return isPostgresConfigured() ? pgRepo : jsonRepo;
}

export type {
  AddCertificateInput,
  AnalyticsPeriodDays,
  AnalyticsSummary,
  ClinicRepository,
  CreateBlogPostInput,
  CreateDoctorInput,
  CreateLeadInput,
  CreateReviewInput,
  CreateServiceInput,
  ReviewFilterOptions,
  UpdateBlogPostInput,
  UpdateClinicInput,
  UpdateDoctorInput,
  UpdateLeadInput,
  UpdateReviewInput,
  UpdateServiceInput,
} from "./repository";
