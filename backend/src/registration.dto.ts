import { Transform } from 'class-transformer';
import { IsIn, IsString, Matches, MaxLength } from 'class-validator';

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
  'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
  'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const namePattern = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;
const documentPattern = /^[A-Za-z0-9][A-Za-z0-9 /-]{0,49}$/;

export class CreateRegistrationDto {
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  @Matches(namePattern, { message: 'Enter a valid first name using letters, spaces, apostrophes or hyphens.' })
  firstName!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(100)
  @Matches(namePattern, { message: 'Enter a valid last name using letters, spaces, apostrophes or hyphens.' })
  lastName!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(50)
  @Matches(documentPattern, { message: 'Enter a valid NYSC certificate number (up to 50 characters).' })
  nyscCertNo!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(50)
  @Matches(documentPattern, { message: 'Enter a valid voters card number (up to 50 characters).' })
  votersCardNo!: string;

  @Transform(trim)
  @IsIn(NIGERIAN_STATES, { message: 'Please select a valid Nigerian state.' })
  stateOfResidence!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString()
  @MaxLength(254)
  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: 'Enter a valid email address.' })
  email!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.replace(/[\s()-]/g, '') : value)
  @IsString()
  @Matches(/^(?:\+?234|0)[789][01]\d{8}$/, { message: 'Enter a valid Nigerian phone number.' })
  whatsapp!: string;
}
