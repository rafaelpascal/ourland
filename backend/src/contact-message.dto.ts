import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export const CONTACT_MESSAGE_SUBJECTS = [
  'Join the Movement',
  'Share Information / Report',
  'Media Enquiry',
  'Partnership & Collaboration',
  'General Enquiry',
] as const;

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const namePattern = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

export class CreateContactMessageDto {
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  @Matches(namePattern, { message: 'Enter a valid first name using letters, spaces, apostrophes or hyphens.' })
  fname!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(100)
  @Matches(namePattern, { message: 'Enter a valid last name using letters, spaces, apostrophes or hyphens.' })
  lname!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString()
  @MaxLength(254)
  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: 'Enter a valid email address.' })
  email!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Matches(/^[+0-9\s()-]*$/, { message: 'Enter a valid phone number or leave this field blank.' })
  phone!: string;

  @Transform(trim)
  @IsIn(CONTACT_MESSAGE_SUBJECTS, { message: 'Please select a valid topic.' })
  subject!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  @Matches(/\S/, { message: 'Enter a message.' })
  message!: string;
}
